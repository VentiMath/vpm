'use strict';
const path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const cases=[['env node','#!/usr/bin/env node\ncode','node'],['direct flag','#!/bin/bash -e -x\ncode','bash -e'],['ordinary text','const x=1;\n#!ignored',null],['deep path','#!/'+('folder/'.repeat(1000))+'node --flag rest','node --flag']].map(([name,text,want])=>({name,make(file){const fn=require(file);return()=>fn(text)},validate(value){assert.equal(value,want)}}));
require('../../../scripts/bench-process.cjs').run({root,upstream:require.resolve('shebang-command',{paths:[path.resolve(__dirname,'../../../scripts/shebang-command-conformance')]}),vpm:root+'/index.cjs',cases,files:['index.cjs','../vshebang-regex/index.cjs','bench/compare.cjs','../../scripts/shebang-command-conformance/package-lock.json']}).catch(e=>{console.error(e);process.exitCode=1});
