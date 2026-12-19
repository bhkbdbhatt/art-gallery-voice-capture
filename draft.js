import {parse} from 'chrono-node/en'
import {languages} from './languages.js'

function localDate(date){
  return [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-')
}

export function dateIn(text, reference = new Date(), locale='en-US') {
  const language=languages[locale]
  if(locale.endsWith('-IN')){
    // Indic decimal digit ranges begin at U+0966, then repeat every 128 code points.
    const normalized=text.normalize().replace(/\p{Nd}/gu,d=>{
      const code=d.codePointAt(0)
      return code>=0x966 && code<=0xd6f ? String((code-0x966)%128) : d
    })
    const numeric=normalized.match(/(?<!\d)(\d{1,2})[./-](\d{1,2})[./-](\d{4})(?!\d)/)
    if(numeric){
      const [,day,month,year]=numeric.map(Number)
      const date=new Date(year,month-1,day)
      return date.getMonth()===month-1 && date.getDate()===day ? localDate(date) : ''
    }
    if(language?.days){
      const offsets=new Set()
      for(const [index,word] of language.days.normalize().split(' ').entries()){
        if(normalized.includes(word))offsets.add((index-reference.getDay()+7)%7)
      }
      for(const [offset,words] of [language.today,language.tomorrow].entries()){
        if(new RegExp(`(?<![\\p{L}\\p{M}])(?:${words.normalize()})(?![\\p{L}\\p{M}])`,'u').test(normalized))offsets.add(offset)
      }
      if(offsets.size>1)return ''
      if(offsets.size){
        const date=new Date(reference)
        date.setDate(date.getDate()+[...offsets][0])
        return localDate(date)
      }
    }
    text=normalized
  }
  const result = parse(text,reference,{forwardDate:true}).find(r=>r.start.isCertain('day') || r.start.isCertain('weekday'))
  return result ? localDate(result.start.date()) : ''
}

export function draft(text,reference,locale='en-US'){
  if(languages[locale]?.days){
    const address=text.trim().match(/^([\p{L}\p{M}]+(?:\s+[\p{L}\p{M}]+)?)\s*(?:,|:|\s+(?:कृपया|को|जी|দয়া করে|দয়া করে|தயவுசெய்து|దయచేసి|કૃપા કરીને|ದಯವಿಟ್ಟು|ദയവായി|ਕਿਰਪਾ ਕਰਕੇ)(?=\s))\s*/u)
    const owner=address && !dateIn(address[1],reference,locale) ? address[1] : ''
    const task=(owner?text.trim().slice(address[0].length):text.trim()).replace(/[।.!?]$/u,'')
    return {owner,task,due:dateIn(text,reference,locale)}
  }
  const owner = text.match(/(?:assign(?:ed)? (?:this )?to|ask|have|assignee:?)\s+([A-Z][a-z]+(?: [A-Z][a-z]+)?)/)?.[1]
    || text.match(/(?:^|[.!?]\s+)([A-Z][a-z]+(?: [A-Z][a-z]+)?)(?:,| should| needs to| please| can you)/)?.[1] || ''
  const action=text.split(/(?<=[.!?])\s+/).find(s=>/\b(process|pay|check|send|transfer|confirm|schedule|verify|contact|review|prepare|release|follow up)\b/i.test(s)) || text
  const task=action.replace(owner,'').replace(/^[,\s]*(?:please |should |needs to |can you )*/i,'').replace(/[.!?]$/,'')
  return {owner,task:task.charAt(0).toUpperCase()+task.slice(1),due:dateIn(text,reference,locale)}
}
