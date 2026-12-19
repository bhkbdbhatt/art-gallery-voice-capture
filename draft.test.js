import test from 'node:test'
import assert from 'node:assert/strict'
import {draft,dateIn} from './draft.js'
import {languages} from './languages.js'

const saturday=new Date(2026,11,19,18)

test('Friday examples propose an owner and the upcoming Friday in every memo language',()=>{
  for(const [locale,{example}] of Object.entries(languages)){
    const result=draft(example,saturday,locale)
    assert.equal(result.owner,example.split(',')[0],locale)
    assert.equal(result.due,'2026-12-25',locale)
    assert.ok(result.task.length>0,locale)
  }
})

test('Indian dates use local digits and day-first order without rolling invalid dates forward',()=>{
  assert.equal(dateIn('०४/०५/२०२७',saturday,'hi-IN'),'2027-05-04')
  assert.equal(dateIn('০৪/০৫/২০২৭',saturday,'bn-IN'),'2027-05-04')
  assert.equal(dateIn('04/05/2027',saturday,'en-IN'),'2027-05-04')
  assert.equal(dateIn('31/02/2027',saturday,'en-IN'),'')
})

test('relative deadlines follow the memo date and conflicting suggestions stay blank',()=>{
  assert.equal(dateIn('उद्या पैसे पाठवा',new Date(2026,11,31),'mr-IN'),'2027-01-01')
  assert.equal(dateIn('आज या कल',saturday,'hi-IN'),'')
  assert.equal(dateIn('कलाकार को भुगतान भेजें',saturday,'hi-IN'),'')
})
