'use strict';
const {util} = require('vprotobufjs/minimal');
const own = Object.hasOwn;
const plans = new WeakMap();
const wrappers = new Map();
for (const [label, scalar] of Object.entries({
  Double:'double', Float:'float', Int64:'int64', UInt64:'uint64',
  Int32:'int32', UInt32:'uint32', Bool:'bool', String:'string', Bytes:'bytes',
})) wrappers.set('.google.protobuf.' + label + 'Value', scalar);
const integerTypes = new Set(['int32','uint32','sint32','fixed32','sfixed32','int64','uint64','sint64','fixed64','sfixed64']);
const signed64 = new Set(['int64','sint64','sfixed64']);
const identityScalars = new Set(['int32','uint32','sint32','fixed32','sfixed32','bool','string']);
const specialAny = new Set([...wrappers.keys(), ...[
  'Any', 'Value', 'Struct', 'ListValue', 'Duration', 'Timestamp', 'FieldMask',
].map(short => '.google.protobuf.' + short)]);

function set(obj,key,value) {
  if (key === '__proto__') Object.defineProperty(obj,key,{value,writable:true,enumerable:true,configurable:true});
  else obj[key] = value;
}
function object(input,label) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw TypeError(label+' must be an object');
}
function depthCheck(depth) {
  if (depth > 100) throw RangeError('Proto3 JSON nesting exceeds 100');
}
function name(type) {
  return type.fullName || '.' + type.name;
}

// Each entry records both the reflected spelling and the JSON spelling. GAX
// supplies roots from different protobuf runtimes, so avoid instanceof checks.
function plan(type) {
  const fields = type.fieldsArray;
  const cached = plans.get(type);
  if (cached && cached.fields === fields) return cached;
  type.resolveAll();
  const input = Object.create(null);
  const output = Object.create(null);
  for (const field of fields) {
    field.resolve();
    const key = field.options?.json_name ?? field.jsonName ??
      field.name.replace(/_([a-z])/g, (_, c) => c.toUpperCase());
    const target = field.resolvedType;
    const kind = target && name(target);
    const entry = {
      field, key, target, kind,
      sentinel: kind === '.google.protobuf.Value' || kind === '.google.protobuf.NullValue',
      plain: !target && identityScalars.has(field.type),
    };
    output[field.name] = entry;
    for (const alias of [field.name, field.protoName, key]) {
      if (alias == null) continue;
      if (input[alias] && input[alias] !== entry) throw Error('Conflicting JSON field name '+alias);
      input[alias] = entry;
    }
  }
  const result = {fields, input, output, kind:name(type)};
  plans.set(type, result);
  return result;
}

function enumeration(type,value,numeric) {
  if (name(type) === '.google.protobuf.NullValue') return null;
  if (typeof value === 'number') return numeric ? value : type.valuesById[value] ?? value;
  if (typeof value !== 'string') throw TypeError('Enum value must be a string or number');
  return numeric && own(type.values, value) ? type.values[value] : value;
}

function bytesToJSON(value) {
  if(typeof value==='string') return value;
  if(!(value instanceof Uint8Array)) throw TypeError('bytes must be a Uint8Array');
  if(util.Buffer) return (util.Buffer.isBuffer(value)?value:util.Buffer.from(value.buffer,value.byteOffset,value.byteLength)).toString('base64');
  return util.base64.encode(value,0,value.length);
}
function bytesFromJSON(value) {
  // A native round trip validates canonical larger inputs without a JS scan.
  // Noncanonical encodings still pass through the full grammar below.
  let decoded;
  if(typeof value==='string'&&value.length>=128&&util.Buffer) {
    decoded=util.Buffer.from(value,'base64');
    if(decoded.toString('base64')===value) return decoded;
  }
  // A flat character class avoids regexp stack growth on large byte strings.
  if(typeof value!=='string' || value.length%4===1 || (value.endsWith('=')&&value.length%4!==0) || !/^[A-Za-z0-9+/_-]*={0,2}(?![\s\S])/.test(value)) throw TypeError('Invalid base64 bytes');
  if(util.Buffer) return decoded||util.Buffer.from(value,'base64');
  const text=value.replace(/-/g,'+').replace(/_/g,'/'),out=util.newBuffer(util.base64.length(text));
  util.base64.decode(text,out,0);return out;
}
function integer(type,value) {
  if(typeof value!=='string' && typeof value!=='number') throw TypeError(type+' must be an integer string or number');
  if(typeof value==='number') {
    if(!type.endsWith('64')) {
      const unsigned=type==='uint32'||type==='fixed32';
      if(!Number.isInteger(value)||value<(unsigned?0:-2147483648)||value>(unsigned?4294967295:2147483647)) throw RangeError(type+' out of range');
      return value;
    }
    if(!Number.isFinite(value) || !Number.isInteger(value)) throw RangeError('Invalid '+type);
    value=String(value);
  }
  // Ordinary decimal text avoids allocating a match array or a BigInt.
  if(/^(?:-?[1-9][0-9]*|0)(?![\s\S])/.test(value)) {
    const wide=type.endsWith('64'),negative=value[0]==='-',digits=negative?value.slice(1):value;
    const signed=wide?signed64.has(type):type!=='uint32'&&type!=='fixed32';
    const limit=wide?(signed?(negative?'9223372036854775808':'9223372036854775807'):'18446744073709551615'):(signed?(negative?'2147483648':'2147483647'):'4294967295');
    if(negative&&!signed || digits.length>limit.length || digits.length===limit.length&&digits>limit)throw RangeError(type+' out of range');
    return wide?value:Number(value);
  }
  // Expand decimal exponent notation exactly, without rounding through Number.
  const m=/^([+-]?)(\d+)(?:\.(\d*))?(?:[eE]([+-]?\d+))?(?![\s\S])/.exec(value);
  if(!m) throw TypeError('Invalid '+type+' text');
  let digits=(m[2]+(m[3]||'')).replace(/^0+/,''),shift=Number(m[4]||0)-(m[3]?.length||0);
  if(!digits) return type.endsWith('64')?'0':0;
  if(shift<0) {
    if(-shift>digits.length || !/^0*(?![\s\S])/.test(digits.slice(shift))) throw RangeError('Fractional '+type);
    digits=digits.slice(0,shift);
  } else {
    if(shift>20 || digits.length+shift>20) throw RangeError(type+' out of range');
    digits+='0'.repeat(shift);
  }
  if(digits.length>20) throw RangeError(type+' out of range');
  const text=(m[1]==='-'?'-':'')+digits,n=BigInt(text),wide=type.endsWith('64'),signed=wide?signed64.has(type):!['uint32','fixed32'].includes(type);
  const min=signed?(wide?-9223372036854775808n:-2147483648n):0n,max=wide?(signed?9223372036854775807n:18446744073709551615n):(signed?2147483647n:4294967295n);
  if(n<min || n>max) throw RangeError(type+' out of range');
  return wide?text:Number(n);
}
function scalarFrom(type,value) {
  if(integerTypes.has(type)) return integer(type,value);
  switch(type) {
    case 'bytes':return bytesFromJSON(value);
    case 'string':if(typeof value!=='string') throw TypeError('string field must be a string');return value;
    case 'bool':if(typeof value!=='boolean') throw TypeError('bool field must be a boolean');return value;
    case 'double':case 'float': {
      if(value==='NaN') return NaN;
      if(value==='Infinity') return Infinity;
      if(value==='-Infinity') return -Infinity;
      if(typeof value!=='number' && (typeof value!=='string' || !/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?(?![\s\S])/.test(value))) throw TypeError('Invalid floating-point value');
      const n=Number(value);if(!Number.isFinite(n) || (type==='float' && Math.abs(n)>3.4028234663852886e38)) throw RangeError('Floating-point value out of range');return n;
    }
    default:throw Error('Unknown scalar '+type);
  }
}
function scalarTo(type,value) {
  switch(type) {
    case 'bytes':return bytesToJSON(value);
    case 'int64':case 'uint64':case 'sint64':case 'fixed64':case 'sfixed64':return value.toString();
    case 'double':case 'float':return Number.isFinite(value)?value:String(value);
    default:return value;
  }
}
function fraction(nanos,minimum=false) {
  if(nanos===0) return minimum?'.000':'';
  let text=String(Math.abs(nanos)).padStart(9,'0');
  while(text.length>3 && text.endsWith('000')) text=text.slice(0,-3);
  return '.'+text;
}
function timeParts(message,duration) {
  const seconds=Number(message.seconds??0),nanos=message.nanos??0;
  if(!Number.isSafeInteger(seconds)||!Number.isInteger(nanos)||Math.abs(nanos)>999999999) throw RangeError('Invalid seconds/nanoseconds');
  if(duration) {
    if(Math.abs(seconds)>315576000000 || (seconds>0&&nanos<0)||(seconds<0&&nanos>0)) throw RangeError('Invalid Duration');
  } else if(seconds< -62135596800 || seconds>253402300799 || nanos<0) throw RangeError('Invalid Timestamp');
  return [seconds,nanos];
}
function nonzeroTime(seconds,nanos) { const result={};if(seconds)result.seconds=seconds;if(nanos)result.nanos=nanos;return result; }
function timestampFrom(value) {
  if(typeof value!=='string') throw TypeError('Timestamp must be a string');
  const m=/^(\d{4})-(\d{2})-(\d{2})[Tt](\d{2}):(\d{2}):(\d{2})(?:\.(\d{1,9}))?([Zz]|[+-]\d{2}:\d{2})(?![\s\S])/.exec(value);
  if(!m) throw TypeError('Invalid Timestamp');
  const year=+m[1],month=+m[2],day=+m[3],hour=+m[4],minute=+m[5],second=+m[6],zone=m[8];
  const days=[31,year%4===0&&(year%100!==0||year%400===0)?29:28,31,30,31,30,31,31,30,31,30,31];
  if(year<1||month<1||month>12||day<1||day>days[month-1]||hour>23||minute>59||second>59) throw RangeError('Invalid Timestamp date');
  if(zone.length>1 && (+zone.slice(1,3)>23 || +zone.slice(4)>59)) throw RangeError('Invalid Timestamp offset');
  // Date.UTC is faster than reparsing validated text. Its 0–99 year shorthand
  // is avoided with one exact Gregorian 400-year cycle.
  const offset=zone.length===1?0:(+zone.slice(1,3)*3600 + +zone.slice(4)*60)*(zone[0]==='-'?-1:1);
  const seconds=Date.UTC(year<100?year+400:year,month-1,day,hour,minute,second)/1000-(year<100?12622780800:0)-offset;
  if(seconds< -62135596800 || seconds>253402300799) throw RangeError('Timestamp out of range');
  const nanos=Number((m[7]||'').padEnd(9,'0'));return nonzeroTime(seconds,nanos);
}
function durationFrom(value) {
  const m=typeof value==='string'&&/^(-?)(\d+)(?:\.(\d{1,9}))?s(?![\s\S])/.exec(value);
  if(!m) throw TypeError('Invalid Duration');
  const sign=m[1]?-1:1,seconds=sign*Number(m[2]),nanos=sign*Number((m[3]||'').padEnd(9,'0'));
  timeParts({seconds,nanos},true);return nonzeroTime(seconds,nanos);
}
function maskFrom(value) {
  if(typeof value!=='string') throw TypeError('FieldMask must be a string');
  if(!value) return {paths:[]};
  const paths=value.split(',').map(p=>{if(!/^[a-zA-Z][a-zA-Z0-9]*(?:\.[a-zA-Z][a-zA-Z0-9]*)*(?![\s\S])/.test(p)) throw TypeError('Invalid FieldMask path');return p.replace(/[A-Z]/g,c=>'_'+c.toLowerCase());});
  return {paths};
}
function maskTo(message) {
  return message.paths.map(p=>{if(!/^[a-z_][a-z0-9_]*(?:\.[a-z_][a-z0-9_]*)*(?![\s\S])/.test(p)||/_($|[^a-z])/.test(p)) throw TypeError('Non-round-trippable FieldMask path');return p.replace(/_([a-z])/g,(_,c)=>c.toUpperCase());}).join(',');
}
// The Value union appears in structured errors and documents. Its active key
// can be stringValue or string_value depending on the schema's keepCase flag.
function readValue(type, json, depth) {
  depthCheck(depth);
  let arm;
  if (json === null) arm = 'nullValue';
  else if (Array.isArray(json)) arm = 'listValue';
  else switch (typeof json) {
    case 'number':
      if (!Number.isFinite(json)) throw TypeError('Value numbers must be finite');
      arm = 'numberValue';
      break;
    case 'boolean': arm = 'boolValue'; break;
    case 'string': arm = 'stringValue'; break;
    case 'object': arm = 'structValue'; break;
    default: throw TypeError('Value requires JSON data');
  }
  const member = plan(type).input[arm];
  if (!member) throw TypeError('Incomplete Value schema for '+arm);
  const payload = arm === 'nullValue' ? 0 : member.target ? read(member.target, json, depth+1) : json;
  return {[member.field.name]:payload};
}

function writeValue(type, message, options, depth) {
  const {output} = plan(type);
  for (const key of Object.keys(message)) {
    const member = output[key];
    if (!member) continue;
    const payload = message[key];
    if (member.key === 'nullValue') return null;
    if (member.key === 'numberValue' && !Number.isFinite(payload)) throw TypeError('Value numbers must be finite');
    return member.target ? write(member.target, payload, options, depth+1) : payload;
  }
  return null;
}

function values(type, data, convert) {
  if (type.name === 'ListValue') {
    if (!Array.isArray(data)) throw TypeError('ListValue must be an array');
    const target = type.fields.values.resolvedType;
    return data.map(item => convert(target, item));
  }
  object(data, 'Struct');
  const target = type.fields.fields.resolvedType;
  const result = {};
  for (const key of Object.keys(data)) set(result, key, convert(target, data[key]));
  return result;
}

function unpack(type, url) {
  if (typeof url !== 'string' || !url) throw TypeError('Any requires @type and a type URL');
  return type.root.lookupType(url.substring(url.lastIndexOf('/')+1));
}

function write(type, message, options, depth) {
  depthCheck(depth);
  const {kind, output} = plan(type);
  const scalar = wrappers.get(kind);
  if (scalar) return !own(message,'value') || message.value === null ? null : scalarTo(scalar, message.value);
  switch (kind) {
    case '.google.protobuf.Timestamp': {
      const [seconds,nanos] = timeParts(message, false);
      return new Date(seconds*1000).toISOString().slice(0,19)+fraction(nanos,true)+'Z';
    }
    case '.google.protobuf.Duration': {
      const [seconds,nanos] = timeParts(message, true);
      return (seconds < 0 || nanos < 0 ? '-' : '')+Math.abs(seconds)+fraction(nanos)+'s';
    }
    case '.google.protobuf.FieldMask': return maskTo(message);
    case '.google.protobuf.Value': return writeValue(type, message, options, depth);
    case '.google.protobuf.Struct':
    case '.google.protobuf.ListValue':
      return values(type, message.fields ?? message.values, (target, item) => write(target, item, options, depth+1));
    case '.google.protobuf.Any': {
      const url = message[own(type.fields,'type_url') ? 'type_url' : 'typeUrl'];
      const payload = unpack(type, url);
      const value = write(payload, payload.decode(message.value), options, depth+1);
      if (specialAny.has(name(payload))) return {'@type':url, value};
      set(value, '@type', url);
      return value;
    }
  }
  const result = {};
  for (const key of Object.keys(message)) {
    const entry = output[key];
    if (!entry) continue;
    const data = message[key];
    if (data === null) set(result,entry.key,null);
    else if (entry.field.repeated) {
      if (!Array.isArray(data)) throw TypeError('Repeated field must be an array');
      if (data.length) set(result,entry.key,entry.plain ? data.slice() :
        data.map(value => emit(entry,value,options,depth+1)));
    } else if (entry.field.map) {
      const map = {};
      for (const k of Object.keys(data)) set(map,k,emit(entry,data[k],options,depth+1));
      set(result,entry.key,map);
    } else set(result,entry.key,emit(entry,data,options,depth+1));
  }
  return result;
}

function emit({field,target},value,options,depth) {
  if (!target) return scalarTo(field.type,value);
  if (target.values) return enumeration(target,value,options?.numericEnums);
  return write(target,value,options,depth);
}

function parseEntry(entry,value,depth) {
  if (!entry.target) return scalarFrom(entry.field.type,value);
  if (entry.target.values) return entry.sentinel ? 'NULL_VALUE' : enumeration(entry.target,value,false);
  return read(entry.target,value,depth);
}

function collection(entry,data,depth) {
  const {field,sentinel} = entry;
  if (field.repeated) {
    if (data === null) return [];
    if (!Array.isArray(data)) throw TypeError('Repeated field must be an array');
    return data.map(value => {
      if (value === null && !sentinel) throw TypeError('Null repeated element');
      return parseEntry(entry,value,depth);
    });
  }
  if (data === null) return {};
  object(data,'Map');
  const result = {};
  for (const key of Object.keys(data)) {
    const value = data[key];
    if (value === null && !sentinel) throw TypeError('Null map value');
    let normalized = key;
    if (field.keyType === 'bool') {
      if (key !== 'true' && key !== 'false') throw TypeError('Invalid boolean map key');
    } else if (field.keyType !== 'string') {
      if (!/^-?\d+(?![\s\S])/.test(key)) throw TypeError('Invalid integer map key');
      normalized = String(integer(field.keyType,key));
    }
    if (own(result,normalized)) throw Error('Duplicate normalized map key');
    set(result,normalized,parseEntry(entry,value,depth));
  }
  return result;
}

function read(type, json, depth) {
  depthCheck(depth);
  const {kind,input} = plan(type);
  if (kind === '.google.protobuf.Value') return readValue(type,json,depth);
  const scalar = wrappers.get(kind);
  if (scalar) return {value:json === null ? null : scalarFrom(scalar,json)};
  if (json === null) return null;

  switch (kind) {
    case '.google.protobuf.Timestamp': return timestampFrom(json);
    case '.google.protobuf.Duration': return durationFrom(json);
    case '.google.protobuf.FieldMask': return maskFrom(json);
    case '.google.protobuf.Struct':
    case '.google.protobuf.ListValue': {
      const key = type.name === 'Struct' ? 'fields' : 'values';
      return {[key]:values(type,json,(target,item) => readValue(target,item,depth+1))};
    }
    case '.google.protobuf.Any': {
      object(json,'Any');
      const url = own(json,'@type') && json['@type'];
      const payload = unpack(type,url);
      const special = specialAny.has(name(payload));
      if (special && !own(json,'value')) throw TypeError('Any requires value');
      const item = read(payload,special ? json.value : json,depth+1);
      const value = item === null ? null : payload.encode(payload.fromObject(item)).finish();
      return {[own(type.fields,'type_url') ? 'type_url' : 'typeUrl']:url,value};
    }
  }

  object(json,'Message');
  const result = {};
  const used = new Set();
  let selected;
  for (const key of Object.keys(json)) {
    const entry = input[key];
    if (!entry) continue;
    const {field} = entry;
    if (used.has(field)) throw Error('Duplicate field '+field.name);
    used.add(field);
    const value = json[key];
    if (field.map || field.repeated) {
      set(result,field.name,collection(entry,value,depth+1));
      continue;
    }
    // A null scalar is absent. Value and NullValue instead carry a real
    // discriminator, so they must reserve their oneof slot even for null.
    if (value === null && !entry.sentinel && !wrappers.has(entry.kind)) continue;
    if (field.partOf) {
      selected ??= new Set();
      if (selected.has(field.partOf)) throw Error('Multiple oneof values');
      selected.add(field.partOf);
    }
    set(result,field.name,parseEntry(entry,value,depth+1));
  }
  return result;
}

exports.toProto3JSON = (message, options) => {
  if (!message?.$type) throw TypeError('Cannot serialize without .$type; use Type.fromObject first');
  return write(message.$type,message,options,0);
};
exports.fromProto3JSON = (type, json) => {
  const fields = read(type,json,0);
  return fields === null ? null : type.fromObject(fields);
};
