// A deliberately small arithmetic grammar for numeric exercises. No code evaluation.
function parseNumber(source:string):number {
  if(source.length>240)throw Error('Expression too long');
  const normalized=source.trim().replaceAll('−','-').replaceAll('×','*').replaceAll('÷','/').replaceAll('π','pi').replaceAll('²','^2').replaceAll('³','^3').replaceAll('√','sqrt').replaceAll('**','^').replaceAll(',','.');
  const lexer=/\s+|(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?|[a-zA-Z][a-zA-Z0-9]*|[+\-*/^()]/gy;
  const tokens:string[]=[];
  let position=0;
  while(position<normalized.length){
    lexer.lastIndex=position;
    const match=lexer.exec(normalized);
    if(!match)throw Error('Invalid character');
    if(match[0].trim())tokens.push(match[0]);
    position=lexer.lastIndex;
  }
  let index=0;
  function take(value:string){if(tokens[index]===value){index++;return true;}return false;}
  function expression():number {
    let value=product();
    while(true){if(take('+'))value+=product();else if(take('-'))value-=product();else return value;}
  }
  function product():number {
    let value=unary();
    while(true){if(take('*'))value*=unary();else if(take('/'))value/=unary();else return value;}
  }
  function unary():number {
    if(take('+'))return unary();
    if(take('-'))return -unary();
    const value=atom();
    return take('^')?value**unary():value;
  }
  function atom():number {
    if(take('(')){const value=expression();if(!take(')'))throw Error('Missing parenthesis');return value;}
    const token=tokens[index++];
    if(token==='pi')return Math.PI;
    if(token==='e')return Math.E;
    if(token&&/^(?:\d|\.)/.test(token))return Number(token);
    const functions:Record<string,(x:number)=>number>={sqrt:Math.sqrt,ln:Math.log,log2:Math.log2,log10:Math.log10,exp:Math.exp,abs:Math.abs,sin:Math.sin,cos:Math.cos};
    if(token&&Object.hasOwn(functions,token)&&take('(')){
      const value=expression();if(!take(')'))throw Error('Missing parenthesis');return functions[token](value);
    }
    throw Error('Invalid expression');
  }
  const result=expression();
  if(index!==tokens.length||!Number.isFinite(result))throw Error('Invalid result');
  return result;
}

type NumericAnswer=number[][];

function structured(source:string,vector:boolean,matrix:boolean):NumericAnswer {
  const value=source.trim();
  if(matrix||vector){
    if(value.startsWith('[')){
      try {
        const parsed:unknown=JSON.parse(value);
        const row=(item:unknown):item is number[]=>Array.isArray(item)&&item.length>0&&item.every(x=>typeof x==='number'&&Number.isFinite(x));
        if(vector&&row(parsed))return [parsed];
        if(matrix&&Array.isArray(parsed)&&parsed.length>0&&parsed.every(row))return parsed;
      }catch{/* fall through to ASCII notation */}
    }
    const parts=value.replace(/^\[|\]$/g,'').split('|');
    return parts.map(part=>part.split(';').map(parseNumber));
  }
  return [[parseNumber(value)]];
}

export function mathAnswerMatches(input:string,expected:string,tolerance=1e-8):boolean {
  try{
    const matrix=expected.includes('|')||expected.trim().startsWith('[[');
    const vector=!matrix&&(expected.includes(';')||expected.trim().startsWith('['));
    const a=structured(input,vector,matrix),b=structured(expected,vector,matrix);
    return a.length===b.length&&a.every((row,i)=>row.length===b[i].length&&row.every((value,j)=>Math.abs(value-b[i][j])<=tolerance));
  }catch{return false;}
}
