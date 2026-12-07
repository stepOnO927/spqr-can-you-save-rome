import test from 'node:test';
import assert from 'node:assert/strict';
import {campaignDate,campaignMonthIndex,campaignMonthsBetween,campaignYear} from '../campaign-calendar.js';

test('campaign dates cross directly from 1 BCE to 1 CE',()=>{
 assert.equal(campaignMonthsBetween(-1,12,1,1),1);
 assert.equal(campaignMonthsBetween(-1,1,1,1),12);
 assert.equal(campaignMonthIndex(1,1)-campaignMonthIndex(-1,12),1);
 assert.equal(campaignMonthsBetween(-2,12,1,1),13);
});

test('dated reports and campaign year use the correct era in both languages',()=>{
 assert.equal(campaignDate(-1,12),'12/1 BCE');
 assert.equal(campaignDate(1,1),'1/1 CE');
 assert.equal(campaignDate(-1,12,true),'公元前1年12月');
 assert.equal(campaignDate(1,1,true),'公元1年1月');
 assert.equal(campaignYear(-49),'49 BCE');
 assert.equal(campaignYear(1,true),'公元1年');
 assert.equal(campaignDate(0,1),'—');
});
