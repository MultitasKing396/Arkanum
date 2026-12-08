import type { GameState, LocationId } from "./types";
const ROUTINES: Record<string, { start: number; end: number; location: LocationId }[]> = {
 mara:[{start:8,end:18,location:"aurelion-gildenviertel"},{start:18,end:22,location:"aurelion-schenke"}], orin:[{start:6,end:19,location:"aurelion-grossmarkt"},{start:19,end:22,location:"aurelion-schenke"}], seren:[{start:5,end:23,location:"aurelion-stadttor"}],
 liva:[{start:7,end:12,location:"aurelion-schenke"},{start:12,end:17,location:"aurelion-grossmarkt"},{start:17,end:23,location:"aurelion-schenke"}], kael:[{start:10,end:13,location:"aurelion-grossmarkt"},{start:18,end:23,location:"aurelion-schenke"}], bruna:[{start:7,end:18,location:"aurelion-werkstatt"},{start:18,end:21,location:"aurelion-schenke"}], elian:[{start:8,end:19,location:"aurelion-akademie"},{start:19,end:22,location:"aurelion-schenke"}], celene:[{start:8,end:17,location:"aurelion-rathaus"},{start:17,end:20,location:"aurelion-grossmarkt"}], ava:[{start:6,end:20,location:"aurelion-tempel"}]
};
export function getNpcLocation(npcId:string,hour:number):LocationId|null{return ROUTINES[npcId]?.find(p=>hour>=p.start&&hour<p.end)?.location??null;}
export function getWorldEvent(state:Pick<GameState,"day"|"hour">):{title:string;description:string}{
 if(state.hour<6||state.hour>=22)return{title:"Nächtliche Ruhe",description:"Die meisten Geschäfte sind geschlossen. Nur Wachen und vereinzelte Reisende sind unterwegs."};
 if(state.day%7===6&&state.hour>=8&&state.hour<18)return{title:"Großer Markttag",description:"Zusätzliche Händler sind in Aurelion. Auf dem Großmarkt sind Waren heute günstiger."};
 if(state.hour>=18&&state.hour<21)return{title:"Abend in Aurelion",description:"Die Schenken füllen sich. Gerüchte und persönliche Gespräche sind jetzt leichter zu finden."};
 if(state.day%3===0&&state.hour>=9&&state.hour<16)return{title:"Ratssitzung",description:"Im Rathaus werden heute Entscheidungen getroffen. Die Stadtwache ist besonders aufmerksam."};
 return{title:"Ein gewöhnlicher Tag",description:"Aurelion folgt seinem geschäftigen Rhythmus. Bewohner gehen ihren täglichen Aufgaben nach."};
}
export function getWorldSimulationSnapshot(state:Pick<GameState,"day"|"hour"|"minute">) {
 const npcIds = Object.keys(ROUTINES);
 return { day: state.day, hour: state.hour, event: getWorldEvent(state),
  npcs: npcIds.map((id) => ({ id, location: getNpcLocation(id, state.hour) })),
  marketDay: state.day % 7 === 6 && state.hour >= 8 && state.hour < 18,
  night: state.hour < 6 || state.hour >= 22 };
}
export function getWorldSimulationSnapshot(state:Pick<GameState,"day"|"hour"|"minute">) {
 const npcIds = Object.keys(ROUTINES);
 return { day: state.day, hour: state.hour, event: getWorldEvent(state),
  npcs: npcIds.map((id) => ({ id, location: getNpcLocation(id, state.hour) })),
  marketDay: state.day % 7 === 6 && state.hour >= 8 && state.hour < 18,
  night: state.hour < 6 || state.hour >= 22 };
}
export function getMarketPrice(state:Pick<GameState,"day"|"hour"|"factionReputation">,itemId:string,basePrice:number):number{
 const reputation=state.factionReputation?.merchants??0;let factor=1-Math.max(-10,Math.min(20,reputation))*.005;
 if(state.day%7===6&&state.hour>=8&&state.hour<18)factor*=.9;if(itemId==="healing-potion"&&state.hour>=18)factor*=1.08;return Math.max(1,Math.round(basePrice*factor));
}
