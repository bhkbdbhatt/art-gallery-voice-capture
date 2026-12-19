import {parse} from 'chrono-node/en'

export function dateIn(text, reference = new Date()) {
  const result = parse(text,reference,{forwardDate:true}).find(r=>r.start.isCertain('day') || r.start.isCertain('weekday'))
  if(!result) return ''
  const date=result.start.date()
  return [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-')
}

export function draft(text,reference){
  const owner = text.match(/(?:assign(?:ed)? (?:this )?to|ask|have|assignee:?)\s+([A-Z][a-z]+(?: [A-Z][a-z]+)?)/)?.[1]
    || text.match(/(?:^|[.!?]\s+)([A-Z][a-z]+(?: [A-Z][a-z]+)?)(?:,| should| needs to| please| can you)/)?.[1] || ''
  const action=text.split(/(?<=[.!?])\s+/).find(s=>/\b(process|pay|check|send|transfer|confirm|schedule|verify|contact|review|prepare|release|follow up)\b/i.test(s)) || text
  const task=action.replace(owner,'').replace(/^[,\s]*(?:please |should |needs to |can you )*/i,'').replace(/[.!?]$/,'')
  return {owner,task:task.charAt(0).toUpperCase()+task.slice(1),due:dateIn(text,reference)}
}
