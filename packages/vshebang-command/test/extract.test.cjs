'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const parse=require(process.env.VPM_SHEBANG_COMMAND_ENTRY||'../index.cjs');
test('interpreter basename, env and first optional argument',()=>{
 for(const [input,want]of [['#!/bin/sh','sh'],['#! /usr/bin/env node\nbody','node'],['#!/bin/bash -e -x','bash -e'],['#!/usr/bin/env node --inspect','node'],['#!/usr/bin/env -S node','-S'],['#!',''],['#!/usr/bin/env',undefined],['#!/usr/bin/env ',''],['text\n#!/bin/sh',null],['\ufeff#!/bin/sh',null],['',null]])assert.equal(parse(input),want,input);
 assert.equal(parse(),null);
});
test('first-line boundaries and literal whitespace match the command API',()=>{
 for(const end of ['\r','\n','\r\n','\u2028','\u2029'])assert.equal(parse('#!/bin/sh'+end+'not part of command'),'sh');
 for(const [input,want]of [['#!  /bin/sh',' /bin/sh'],['#!\t/bin/sh','sh'],['#!/usr/bin/env  node',''],['#!/bin/sh\t-e','sh\t-e'],['#!/bin/sh ','sh'],['#!/bin/ /next',' /next']])assert.equal(parse(input),want);
});
test('long paths, no shared state and unsupported input types',()=>{
 const text='#!/'+('folder/'.repeat(10000))+'node --flag rest';assert.equal(parse(text),'node --flag');
 for(let i=0;i<100;i++){assert.equal(parse('not a script'),null);assert.equal(parse('#!/bin/sh'),'sh')}
 assert.throws(()=>parse(null),TypeError);assert.throws(()=>parse(1),TypeError);
});
