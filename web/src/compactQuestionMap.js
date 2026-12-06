// Small screens browse the same graph from the center, with all four
// starting questions readable at once and follow-ups one short swipe away.
export function compactQuestionMap(width, viewportWidth, nodes){
 const cx=width/2,height=244,cy=height/2;
 const groupOrder=new Map([['choice',[-1,-1]],['storage',[1,-1]],['phone',[-1,1]],['love',[1,1]]]);
 const rootWidth=Math.max(96,...nodes.filter(n=>n.kind==='root').map(n=>n.w));
 const rootInset=Math.min(92,Math.max(52,(viewportWidth-rootWidth)/2-13));
 const leafInset=Math.min(227,cx-78);
 const seen=new Map();
 const positions=nodes.map(node=>{
  const group=node.parent||node.id;
  const [side,tier]=groupOrder.get(group)??[1,1];
  if(node.kind==='root')return {node,x:cx+side*rootInset,y:cy+tier*58};
  const rank=seen.get(group)??0;
  seen.set(group,rank+1);
  return {node,x:cx+side*leafInset,y:cy+tier*61+(rank===0?-28:28)};
 });
 return {width,height,positions};
}
