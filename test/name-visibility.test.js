import { test } from 'node:test';
import assert from 'node:assert/strict';
import { nameIsHidden, combatantDisplayName, maskTrackerNames, NAME_SCOPE } from '../name-visibility.js';
import { runContextAction } from '../context-actions.js';
import { portraitData } from '../model.js';

const npc = () => ({ id:'a', name:'Aboleth', actor:{type:'npc', name:'Aboleth'}, flags:{[NAME_SCOPE]:{}} });
test('NSC-Namen: globale Vorgabe, individuelle Aufdeckung, SL und SC', async () => {
 const c=npc(), user={isGM:false};
 assert.equal(combatantDisplayName(c,user,true,'Unbekannt'),'Unbekannt');
 assert.equal(combatantDisplayName(c,{isGM:true},true,'Unbekannt'),'Aboleth');
 assert.equal(nameIsHidden(c,false),false);
 const combat={id:'fight',combatants:new Map([['a',c]]),turns:[c]};
 assert.equal(portraitData(combat,user,()=> 'Unbekannt','avatar',true)[0].name,'Unbekannt');
 c.setFlag=async(scope,key,value)=>c.flags[scope][key]=value;
 const env={game:{user,combat}};
 assert.equal(await runContextAction('revealName','fight','a',env),false);
 env.game.user={isGM:true};
 await runContextAction('revealName','fight','a',env);
 assert.equal(nameIsHidden(c,true),false);
 await runContextAction('hideName','fight','a',env);
 assert.equal(nameIsHidden(c,false),true);
 c.actor.type='character'; assert.equal(nameIsHidden(c,true),false);
 assert.equal(await runContextAction('hideName','fight','a',env),false);
});

test('Kampf-Reiter maskiert Text, Tooltip, Alt und ARIA; nutzt angezeigten Kampf ohne Namen zu ändern', () => {
 const c=npc();
 const text={nodeType:3,textContent:'Aboleth'};
 const attrs={alt:'Aboleth',title:'Aboleth', 'data-tooltip':'Aboleth', 'aria-label':'Aboleth'};
 const row={dataset:{entryId:'a'}, childNodes:[text],getAttribute:k=>attrs[k],setAttribute:(k,v)=>attrs[k]=v};
 const app={viewed:{combatants:new Map([['a',c]])}};
 const game={user:{isGM:false}, settings:{get:()=>true},combat:{combatants:new Map()}};
 const html={querySelectorAll:()=>[row]};
 maskTrackerNames(app,html,game,()=> 'Unbekannte Kreatur');
 assert.equal(text.textContent,'Unbekannte Kreatur');
 assert.ok(Object.values(attrs).every(v=>v==='Unbekannte Kreatur'));
 assert.equal(c.name,'Aboleth'); assert.equal(c.actor.name,'Aboleth');
 text.textContent='Aboleth'; c.flags[NAME_SCOPE].nameRevealed=true;
 maskTrackerNames(app,html,game,()=> 'Unbekannt'); assert.equal(text.textContent,'Aboleth');
 c.flags[NAME_SCOPE].nameRevealed=false;game.user.isGM=true;
 maskTrackerNames(app,html,game,()=> 'Unbekannt'); assert.equal(text.textContent,'Aboleth');
});
