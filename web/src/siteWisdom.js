// Primary source transcriptions. Foreign works below are our own Chinese translations.
export const wisdom=[
 {line:'学而不思则罔，思而不学则殆。',by:'孔子《论语·为政》',source:'https://ctext.org/analects/wei-zheng/zh'},
 {line:'读书使人充实，交谈使人机敏，写作使人严谨。',by:'弗朗西斯·培根《论读书》',source:'https://www.gutenberg.org/files/575/575-h/575-h.htm'},
 {line:'不积小流，无以成江海。',by:'荀子《劝学》',source:'https://ctext.org/xunzi/quan-xue/zh'},
 {line:'无知比知识更容易让人自信。',by:'查尔斯·达尔文《人类的由来》',source:'https://www.gutenberg.org/files/2300/2300-h/2300-h.htm'},
 {line:'知是行之始，行是知之成。',by:'王阳明《传习录》',source:'https://zh.wikisource.org/wiki/傳習錄/卷上'},
];

const key='wenhu-quote-index';
export function pickWisdom(previous,route) {
 if(typeof previous?.route!=='string'||!Number.isInteger(previous?.index)||previous.index<0||previous.index>=wisdom.length)
  return {route,index:0};
 return {route,index:previous.route===route?previous.index:(previous.index+1)%wisdom.length};
}
export function mountSiteWisdom(host) {
 if(!host)return;
 let state;
 try{state=JSON.parse(sessionStorage.getItem(key));}catch{}
 const draw=()=>{
  state=pickWisdom(state,location.hash||'#/');
  const {line,by,source}=wisdom[state.index];
  const quote=document.createElement('span');
  quote.textContent='「'+line+'」';
  const attribution=document.createElement('a');
  attribution.href=source;attribution.target='_blank';attribution.rel='noopener noreferrer';
  attribution.textContent=' · '+by;
  host.replaceChildren(quote,attribution);
  try{sessionStorage.setItem(key,JSON.stringify(state));}catch{}
 };
 draw();
 window.addEventListener('hashchange',draw);
}
