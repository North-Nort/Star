(() => {
  const SIZE=10, CORE_CELLS=new Set([4*SIZE+4]);
  const CLASSES={
    warrior:{name:"Воин",weapon:"Меч",icon:"⚔️",attack:3,cards:[
      {id:"guard",name:"Клятвенный щитоносец",type:"creature",creatureType:"Защитник",icon:"🛡️",cost:2,speed:1,hp:5,attack:2,desc:"Защитник воинского ордена. 5 HP, 2 урона."},
      {id:"cleave",name:"Рассекающий удар",type:"spell",icon:"🗡️",cost:2,damage:4,desc:"Классовая техника: 4 урона Сердцу."}
    ]},
    mage:{name:"Маг",weapon:"Посох",icon:"🪄",attack:2,cards:[
      {id:"familiar",name:"Астральный фамильяр",type:"creature",creatureType:"Магический спутник",icon:"🔮",cost:2,speed:1,hp:3,attack:2,desc:"Магический спутник. 3 HP, 2 урона."},
      {id:"starbolt",name:"Звёздный разряд",type:"spell",icon:"🌠",cost:2,damage:5,desc:"Классовое заклинание: 5 урона Сердцу."}
    ]},
    ranger:{name:"Следопыт",weapon:"Лук",icon:"🏹",attack:2,cards:[
      {id:"hawk",name:"Дух-хранитель",type:"creature",creatureType:"Дух-зверь",icon:"🦅",cost:2,speed:1,hp:3,attack:2,desc:"Верный спутник. 3 HP, 2 урона."},
      {id:"arrow",name:"Стрела рассвета",type:"spell",icon:"✨",cost:1,damage:4,desc:"Классовый выстрел: 4 урона Сердцу."}
    ]}
  };
  const COMMON=[
    {id:"sentinel",name:"Звёздный страж",type:"creature",creatureType:"Страж",icon:"🛡️",cost:2,speed:1,hp:4,attack:2,desc:"Крепкий защитник. 4 HP, 2 урона."},
    {id:"wisp",name:"Эфирный огонёк",type:"creature",creatureType:"Дух",icon:"🧚",cost:1,speed:1,hp:2,attack:1,desc:"Быстрый дух. 2 HP, 1 урон."},
    {id:"golem",name:"Рунный голем",type:"creature",creatureType:"Голем",icon:"🗿",cost:3,speed:1,hp:6,attack:3,desc:"Тяжёлый боец. 6 HP, 3 урона."},
    {id:"comet",name:"Падающая звезда",type:"spell",icon:"☄️",cost:2,damage:5,desc:"Общее заклинание: 5 урона Сердцу."},
    {id:"arc",name:"Дуга мироздания",type:"spell",icon:"⚡",cost:1,damage:3,desc:"Общее заклинание: 3 урона Сердцу."}
  ];
  const state={coreHp:45,active:1,mana:3,damage:{1:0,2:0},units:[],selectedCard:null,selectedUnit:null,nextUnitId:1,hands:{1:[],2:[]},decks:{1:[],2:[]},heroes:{1:"warrior",2:"mage"},over:false,round:1};
  const $=id=>document.getElementById(id),board=$("board"),hand=$("hand");
  function shuffled(cards){const a=[...cards];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
  function buildDeck(p){return shuffled([...COMMON,...CLASSES[state.heroes[p]].cards]);}
  function drawHand(p){const deck=state.decks[p];state.hands[p]=[deck.shift(),deck.shift(),deck.shift()].filter(Boolean);if(deck.length===0)state.decks[p]=buildDeck(p);}
  function log(message){const item=document.createElement("li");item.textContent=message;$("log").prepend(item);}
  function isCore(i){return CORE_CELLS.has(i);}
  function neighbors(i){const x=i%SIZE,y=Math.floor(i/SIZE);return [[x+1,y],[x-1,y],[x,y+1],[x,y-1]].filter(([a,b])=>a>=0&&a<SIZE&&b>=0&&b<SIZE).map(([a,b])=>b*SIZE+a);}
  function unitAt(i){return state.units.find(u=>u.pos===i);}
  function reachableCells(start,range){
    const distance=new Map([[start,0]]),queue=[start];
    while(queue.length){
      const current=queue.shift(),steps=distance.get(current);
      if(steps>=range)continue;
      for(const next of neighbors(current)){
        if(distance.has(next)||isCore(next)||unitAt(next))continue;
        distance.set(next,steps+1);queue.push(next);
      }
    }
    return [...distance.entries()].filter(([pos,steps])=>pos!==start&&steps<=range).map(([pos])=>pos);
  }
  function ownsTurn(u){return u&&u.owner===state.active;}
  function playerName(p){return "Игрок "+p;}
  function addHero(p){const c=CLASSES[state.heroes[p]];state.units.push({id:state.nextUnitId++,owner:p,pos:p===1?87:12,hp:0,attack:c.attack,icon:c.icon,hero:true,moved:false,attacked:false});}
  function renderBoard(){
    board.innerHTML="";
    board.style.gridTemplateColumns="repeat(10, minmax(0, 1fr))";
    board.style.gridTemplateRows="repeat(10, minmax(0, 1fr))";
    board.setAttribute("aria-label","Игровое поле 10 на 10. Сердце Мироздания занимает одну центральную клетку.");
    for(let i=0;i<SIZE*SIZE;i++){
      const cell=document.createElement("button");cell.type="button";cell.className="cell";cell.setAttribute("role","gridcell");
      if(isCore(i))cell.classList.add("core");
      const unit=unitAt(i);
      if(unit){
        if(unit.hero)cell.classList.add("hero-cell");
        if(state.selectedUnit===i)cell.classList.add("selected");
        const glyph=document.createElement("span");glyph.className="unit p"+unit.owner+(unit.hero?" hero":"");glyph.textContent=unit.icon;cell.append(glyph);
        if(unit.hero){const mark=document.createElement("span");mark.className="hero-mark";mark.textContent="ГЕРОЙ";cell.append(mark);}
        else{const hp=document.createElement("span");hp.className="hp";hp.textContent=unit.hp;cell.append(hp);}
      }else if(state.selectedUnit!==null){
        const selected=unitAt(state.selectedUnit);
        if(selected&&ownsTurn(selected)&&reachableCells(state.selectedUnit,selected.hero?1:(selected.speed||1)).includes(i))cell.classList.add("move-target");
      }
      cell.dataset.row=Math.floor(i/SIZE)+1;cell.dataset.column=(i%SIZE)+1;
      cell.addEventListener("click",()=>onCellClick(i));board.append(cell);
    }
  }
  function renderHand(){
    hand.innerHTML="";
    state.hands[state.active].forEach((card,index)=>{
      const b=document.createElement("button");b.type="button";b.className="card "+(card.type==="spell"?"spell ":"creature ")+(state.selectedCard===index?"selected":"");
      b.innerHTML='<span class="card-frame-corner corner-tl"></span><span class="card-frame-corner corner-tr"></span><span class="card-frame-corner corner-bl"></span><span class="card-frame-corner corner-br"></span><span class="card-topline"><span class="card-series">ХРОНИКИ МИРОЗДАНИЯ</span><span class="card-rarity"></span></span><span class="card-art"><span class="card-art-halo"></span><span class="card-art-sigil"></span><span class="card-icon"></span><span class="card-art-caption"></span></span><span class="card-type"></span><span class="card-subtype"></span><span class="card-name"></span><span class="card-desc"></span><span class="card-divider"><i></i><b>✧</b><i></i></span><span class="card-stats"></span><span class="card-bottom"><span class="card-number"></span><span class="card-cost"><span class="cost-label">СТОИМОСТЬ</span><span class="cost-gem">✦</span><span class="cost-value"></span><span class="cost-unit">МАНЫ</span></span></span>';
      const common=["sentinel","wisp","golem","comet","arc"].includes(card.id);
      b.querySelector(".card-rarity").textContent=common?"ОБЩАЯ":"КЛАССОВАЯ";
      b.querySelector(".card-icon").textContent=card.icon;
      b.querySelector(".card-art-sigil").textContent=card.type==="spell"?"✧":"✥";
      b.querySelector(".card-art-caption").textContent=card.type==="spell"?"ARCANA · SPELLCRAFT":"BESTIARY · SUMMONED";
      b.querySelector(".card-name").textContent=card.name;
      b.querySelector(".card-type").textContent=card.type==="spell"?"✦ ЗАКЛИНАНИЕ ✦":"✦ СУЩЕСТВО ✦";
      b.querySelector(".card-subtype").textContent=card.type==="creature"?"ТИП СУЩЕСТВА · "+(card.creatureType||"Не определён"):"АРКАНА · МАГИЧЕСКИЙ ЭФФЕКТ";
      b.querySelector(".card-desc").textContent=card.desc;
      b.querySelector(".card-number").textContent="КОД · "+card.id.toUpperCase();
      b.querySelector(".cost-value").textContent=card.cost;
      const stats=b.querySelector(".card-stats");
      if(card.type==="creature"){
        stats.classList.add("creature-corner-stats");
        stats.innerHTML='<span class="corner-stat stat-cost" title="Стоимость маны">✦ <b>'+card.cost+'</b></span><span class="corner-stat stat-speed" title="Скорость">➤ <b>'+(card.speed??1)+'</b></span><span class="corner-stat stat-attack" title="Атака">⚔ <b>'+card.attack+'</b></span><span class="corner-stat stat-health" title="Здоровье">♥ <b>'+card.hp+'</b></span>';
      }else{
        stats.innerHTML='<span class="mini-stat spell-stat"><b>✧</b><strong>'+card.damage+'</strong><small>УРОН</small></span><span class="mini-stat spell-stat"><b>◎</b><strong>ЦЕЛЬ</strong><small>СЕРДЦЕ</small></span>';
      }
      b.disabled=card.cost>state.mana||state.over;
      b.addEventListener("click",()=>{if(b.disabled)return;state.selectedUnit=null;if(card.type==="spell"){castSpell(index);return;}state.selectedCard=state.selectedCard===index?null:index;render();});hand.append(b);
    });
  }
  function render(){
    renderBoard();renderHand();$("active-player").textContent=playerName(state.active);$("end-turn").disabled=state.over;
    $("core-hp").textContent=state.coreHp;$("core-hp-bar").style.width=(state.coreHp/45*100)+"%";
    $("p1-damage").textContent=state.damage[1]+" урона";$("p2-damage").textContent=state.damage[2]+" урона";
    [1,2].forEach(p=>{const c=CLASSES[state.heroes[p]];$("p"+p+"-class").textContent=c.name+" · "+c.weapon;});
  }
  function finishGame(){
    state.over=true;hand.closest(".hand-dock").classList.add("hidden");const winner=state.damage[1]===state.damage[2]?0:(state.damage[1]>state.damage[2]?1:2);
    $("result-title").textContent=winner?playerName(winner)+" побеждает":"Ничья";
    $("result-copy").textContent="Сердце разрушено. Урон: Игрок 1 — "+state.damage[1]+", Игрок 2 — "+state.damage[2]+".";
    $("modal").classList.remove("hidden");render();
  }
  function addDamage(amount){
    const dealt=Math.min(amount,state.coreHp);state.coreHp-=dealt;state.damage[state.active]+=dealt;
    log(playerName(state.active)+" наносит Сердцу "+dealt+" урона.");if(state.coreHp<=0)finishGame();
  }
  function castSpell(index){
    const card=state.hands[state.active][index];if(!card||card.type!=="spell"||card.cost>state.mana)return;
    state.mana-=card.cost;addDamage(card.damage);state.hands[state.active].splice(index,1);state.selectedCard=null;render();
  }
  function onCellClick(index){
    if(state.over)return;const clicked=unitAt(index);
    if(state.selectedCard!==null){
      const card=state.hands[state.active][state.selectedCard];if(!card||card.type!=="creature")return;
      const row=Math.floor(index/SIZE),validSide=state.active===1?row>=7:row<=2;
      if(isCore(index)||clicked||!validSide){log("Призывать можно на свободные клетки своей половины.");return;}
      if(card.cost>state.mana)return;
      state.units.push({id:state.nextUnitId++,owner:state.active,pos:index,hp:card.hp,attack:card.attack,icon:card.icon,speed:card.speed||1,moved:false,attacked:false});
      state.mana-=card.cost;log(playerName(state.active)+" призывает: "+card.name+".");
      state.hands[state.active].splice(state.selectedCard,1);state.selectedCard=null;render();return;
    }
    if(state.selectedUnit!==null){
      const unit=state.units.find(u=>u.pos===state.selectedUnit);
      if(unit&&ownsTurn(unit)){
        if(!unit.attacked&&clicked&&clicked.owner!==state.active&&neighbors(unit.pos).includes(index)){
          if(clicked.hero){log("Герой неуязвим — его нельзя атаковать.");return;}
          clicked.hp-=unit.attack;unit.attacked=true;log(playerName(state.active)+" атакует существо противника ("+unit.attack+" урона).");
          if(clicked.hp<=0){state.units=state.units.filter(u=>u.id!==clicked.id);log("Существо противника повержено.");}
          state.selectedUnit=null;render();return;
        }
        if(isCore(index)&&neighbors(unit.pos).includes(index)&&!unit.attacked){
          unit.attacked=true;addDamage(unit.attack);state.selectedUnit=null;render();return;
        }
        if(!clicked&&!isCore(index)&&reachableCells(unit.pos,unit.hero?1:(unit.speed||1)).includes(index)&&!unit.moved){
          unit.pos=index;unit.moved=true;state.selectedUnit=null;log((unit.hero?"Герой ":"Существо ")+playerName(state.active)+" перемещается.");render();return;
        }
      }
    }
    if(clicked&&ownsTurn(clicked)){state.selectedUnit=state.selectedUnit===index?null:index;render();}
    else{state.selectedUnit=null;render();}
  }
  function endTurn(){
    if(state.over)return;state.selectedCard=null;state.selectedUnit=null;state.active=state.active===1?2:1;
    if(state.active===1)state.round++;state.mana=3;
    state.units.filter(u=>u.owner===state.active).forEach(u=>{u.moved=false;u.attacked=false;});
    drawHand(state.active);log("Начинает ход "+playerName(state.active)+". Раунд "+state.round+".");render();
  }
  function startGame(){
    hand.closest(".hand-dock").classList.remove("hidden");
    state.heroes={1:$("class-p1").value,2:$("class-p2").value};
    state.coreHp=45;state.active=1;state.mana=3;state.damage={1:0,2:0};state.units=[];state.selectedCard=null;state.selectedUnit=null;
    state.nextUnitId=1;state.over=false;state.round=1;state.decks={1:buildDeck(1),2:buildDeck(2)};
    addHero(1);addHero(2);drawHand(1);drawHand(2);$("log").innerHTML="";$("modal").classList.add("hidden");$("setup-modal").classList.add("hidden");
    log("Матч начался. Герои вышли на поле. Игрок 1 делает первый ход.");render();
  }
  function reset(){ hand.closest(".hand-dock").classList.add("hidden"); $("setup-modal").classList.remove("hidden"); }
  $("start-game").addEventListener("click",startGame);$("end-turn").addEventListener("click",endTurn);
  $("reset").addEventListener("click",reset);$("play-again").addEventListener("click",reset);
  const battleView=$("battle-view"),libraryView=$("library-view");
  document.querySelectorAll(".main-tab").forEach(tab=>tab.addEventListener("click",()=>{
    const library=tab.dataset.tab==="library";
    document.querySelectorAll(".main-tab").forEach(item=>item.classList.toggle("active",item===tab));
    battleView.classList.toggle("hidden",library);libraryView.classList.toggle("hidden",!library);
  }));
  render();
})();