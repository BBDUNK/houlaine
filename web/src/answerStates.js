import {sourceRef} from '../../shared/ask-schema.mjs';
import {experienceAnnotations} from './data/experienceAnnotations.js';

const flat = s => String(s??'').trim().replace(/\s+/gu,' ');
function verifiedCuratedState(input, excerpts){
 if(!input?.description||!input?.evidence)return null;
 const quote=flat(input.evidence);
 if(quote.length<6||quote.length>22||!excerpts.some(x=>x.includes(quote)))return null;
 return {...input,evidence:quote};
}

export function experienceFor(person,item,branch) {
 const ref=sourceRef(person?.url??person?.sourceUrl??person?.source);
 if(!ref?.id||!item?.id)return null;
 const normalized={topicId:item.id,topicTitle:item.title,personId:String(person.id??ref.id),
  branchId:branch.id,author:person.author,source:ref.url,item,materialType:'excerpt',
  provenance:item.isPrivateImport?'live':'curated',fetchedAt:item.fetchedAt??null};
 if(item.isPrivateImport){
  const x=person.journey;
  // Only the backend sets these after an exact comparison with the fetched source.
  return {...normalized,kind:x?.kind??'unknown',choice:x?.choice??null,
   start:x?.startEvidence?{description:x.start,evidence:x.startEvidence}:null,
   end:x?.evidence?{description:x.end,evidence:x.evidence}:null,suggestedQuestion:x?.nextQuestion};
 }
 const x=experienceAnnotations[ref.url];
 const srcQuotes=[flat(person.evidence),...(person.scenes??[]).filter(s=>sourceRef(s.evidenceUrl??person.sourceUrl)?.url===ref.url).map(s=>flat(s.evidenceQuote))].filter(Boolean);
 return {...normalized,kind:x?.kind??'unknown',choice:x?.choice??null,
  start:verifiedCuratedState(x?.start,srcQuotes),end:verifiedCuratedState(x?.end,srcQuotes)};
}

// Backwards-compatible formatting for existing private imports and new indexed reader cards.
export function stateFor(person,item,branch){
 const indexed=item&&branch?experienceFor(person,item,branch):null;
 if(indexed?.start||indexed?.end) return {
  start:indexed.start?.description,choice:indexed.choice,end:indexed.end?.description,
  quote:indexed.end?.evidence??indexed.start?.evidence,kind:indexed.kind,type:indexed.provenance,
  nextQuestion:indexed.suggestedQuestion,startQuote:indexed.start?.evidence,endQuote:indexed.end?.evidence,
 };
 const state=person?.journey;
 return state?.evidence && state?.start && state?.choice && state?.end && state?.nextQuestion
   ? {...state,quote:state.evidence,type:'live'} : null;
}
