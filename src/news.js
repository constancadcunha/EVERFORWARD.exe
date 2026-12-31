const ignored=new Set('the a an and or of to in on for with from by at as is are was were be been it its this that after over into about how why what who will has have had not but new says say you your they their his her more than out up'.split(' '));
const wordsOf=title=>new Set(title.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu,' ').split(/\s+/).filter(word=>word.length>2&&!ignored.has(word)));
// Articles about the same event usually share most of their distinctive headline words.
export function groupStories(articles) {
  const groups=[];
  const seen=new Set();
  for(const article of articles){
    if(seen.has(article.url))continue;
    seen.add(article.url);
    const words=wordsOf(article.title);
    const match=words.size>=3&&groups.find(group=>{const shared=[...words].filter(word=>group.words.has(word)).length;return shared>=3&&shared/Math.min(words.size,group.words.size)>=.6;});
    if(match)match.others.push(article);else groups.push({lead:article,words,others:[]});
  }
  return groups;
}
export function editionStories(edition,news) {
  const muted=(news?.muted||[]).map(word=>word.toLowerCase());
  const topics=news?.topics||[];
  const articles=(edition?.sources||[]).filter(source=>!topics.length||source.custom||topics.includes(source.topic)).flatMap(source=>source.articles.map(article=>({...article,topic:source.topic,opinion:source.opinion})));
  const kept=articles.filter(article=>!muted.some(word=>(article.title+' '+(article.summary||'')).toLowerCase().includes(word)));
  return {groups:groupStories(kept.sort((a,b)=>(b.published||'').localeCompare(a.published||''))),hidden:articles.length-kept.length};
}
