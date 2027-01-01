(() => {
  const SIZE = 9;
  const CORE_CELLS = new Set();
  for (let y = 3; y <= 5; y++) for (let x = 3; x <= 5; x++) CORE_CELLS.add(y * SIZE + x);

  const CARD_POOL = [
    { id:"sentinel", name:"Звёздный страж", type:"creature", icon:"🛡️", cost:2, hp:4, attack:2, desc:"Крепкий защитник. 4 HP, 2 урона." },
    { id:"wisp", name:"Эфирный огонёк", type:"creature", icon:"🧚", cost:1, hp:2, attack:1, desc:"Быстрый дух. 2 HP, 1 урон." },
    { id:"golem", name:"Рунный голем", type:"creature", icon:"🗿", cost:3, hp:6, attack:3, desc:"Тяжёлый боец. 6 HP, 3 урона." },
    { id:"comet", name:"Падающая звезда", type:"spell", icon:"☄️", cost:2, damage:5, desc:"Наносит Сердцу 5 прямого урона." },
    { id:"arc", name:"Дуга мироздания", type:"spell", icon:"⚡", cost:1, damage:3, desc:"Наносит Сердцу 3 прямого урона." }
  ];

  const state = {
    coreHp:45, active:1, mana:3, damage:{1:0,2:0}, units:[], selectedCard:null,
    selectedUnit:null, nextUnitId:1, hands:{1:[],2:[]}, decks:{1:[],2:[]}, over:false, round:1
  };

  const $ = id => document.getElementById(id);
  const board = $("board");
  const hand = $("hand");

  function shuffledPool() {
    const cards = [...CARD_POOL];
    for (let i=cards.length-1;i>0;i--) {
      const j=Math.floor(Math.random()*(i+1));
      [cards[i],cards[j]]=[cards[j],cards[i]];
    }
    return cards;
  }
  state.decks[1]=shuffledPool(); state.decks[2]=shuffledPool();

  function drawHand(player) {
    const deck=state.decks[player];
    state.hands[player]=[deck.shift(),deck.shift(),deck.shift()].filter(Boolean);
    if (deck.length===0) state.decks[player]=shuffledPool();
  }
  drawHand(1); drawHand(2);

  function log(message) {
    const item=document.createElement("li");
    item.textContent=message;
    $("log").prepend(item);
  }
  function isCore(index){return CORE_CELLS.has(index)}
  function neighbors(index) {
    const x=index%SIZE,y=Math.floor(index/SIZE);
    return [[x+1,y],[x-1,y],[x,y+1],[x,y-1]]
      .filter(([a,b])=>a>=0&&a<SIZE&&b>=0&&b<SIZE)
      .map(([a,b])=>b*SIZE+a);
  }
  function unitAt(index){return state.units.find(u=>u.pos===index)}
  function ownsTurn(unit){return unit&&unit.owner===state.active}
  function playerName(p){return p===1?"Игрок 1":"Игрок 2"}

  function renderBoard() {
    board.innerHTML="";
    for(let i=0;i<SIZE*SIZE;i++){
      const cell=document.createElement("button");
      cell.type="button"; cell.className="cell"; cell.setAttribute("role","gridcell");
      if(isCore(i)) cell.classList.add("core");
      if(state.selectedUnit===i) cell.classList.add("selected");
      const unit=unitAt(i);
      if(unit){
        const glyph=document.createElement("span");
        glyph.className="unit p"+unit.owner; glyph.textContent=unit.icon;
        cell.append(glyph);
        const hp=document.createElement("span");hp.className="hp";hp.textContent=unit.hp;cell.append(hp);
      }
      if(state.selectedUnit!==null){
        const selected=unitAt(state.selectedUnit);
        if(selected&&ownsTurn(selected)&&neighbors(state.selectedUnit).includes(i)&&!unit&&!isCore(i))cell.classList.add("move-target");
      }
      cell.addEventListener("click",()=>onCellClick(i));
      board.append(cell);
    }
  }

  function renderHand() {
    hand.innerHTML="";
    state.hands[state.active].forEach((card,index)=>{
      const button=document.createElement("button");
      button.type="button";
      button.className="card "+(card.type==="spell"?"spell ":"")+(state.selectedCard===index?"selected":"");
      button.innerHTML='<span class="card-icon"></span><span class="card-name"></span><span class="card-type"></span><span class="card-desc"></span><span class="card-cost"></span>';
      button.querySelector(".card-icon").textContent=card.icon;
      button.querySelector(".card-name").textContent=card.name;
      button.querySelector(".card-type").textContent=card.type==="spell"?"ЗАКЛИНАНИЕ":"СУЩЕСТВО";
      button.querySelector(".card-desc").textContent=card.desc;
      button.querySelector(".card-cost").textContent="✦ "+card.cost+" маны";
      button.disabled=card.cost>state.mana||state.over;
      button.addEventListener("click",()=>{
        if(button.disabled)return;
        state.selectedUnit=null;
        if(card.type==="spell"){castSpell(index);return;}
        state.selectedCard=state.selectedCard===index?null:index;
        render();
      });
      hand.append(button);
    });
  }

  function render() {
    renderBoard();renderHand();
    $("active-player").textContent=playerName(state.active);
    $("end-turn").disabled=state.over;
    $("core-hp").textContent=state.coreHp;
    $("core-hp-bar").style.width=(state.coreHp/45*100)+"%";
    $("p1-damage").textContent=state.damage[1]+" урона";
    $("p2-damage").textContent=state.damage[2]+" урона";
  }

  function addDamage(amount) {
    const dealt=Math.min(amount,state.coreHp);
    state.coreHp-=dealt;
    state.damage[state.active]+=dealt;
    log(playerName(state.active)+" наносит Сердцу "+dealt+" урона.");
    if(state.coreHp<=0)finishGame();
  }
  function finishGame() {
    state.over=true;
    const winner=state.damage[1]===state.damage[2]?0:(state.damage[1]>state.damage[2]?1:2);
    $("result-title").textContent=winner?playerName(winner)+" побеждает":"Ничья";
    $("result-copy").textContent="Сердце разрушено. Урон: Игрок 1 — "+state.damage[1]+", Игрок 2 — "+state.damage[2]+".";
    $("modal").classList.remove("hidden");
    render();
  }

  function castSpell(index) {
    const card=state.hands[state.active][index];
    if(!card||card.type!=="spell"||card.cost>state.mana)return;
    state.mana-=card.cost;
    addDamage(card.damage);
    state.hands[state.active].splice(index,1);
    state.selectedCard=null;
    render();
  }

  function onCellClick(index) {
    if(state.over)return;
    const clicked=unitAt(index);
    if(state.selectedCard!==null){
      const card=state.hands[state.active][state.selectedCard];
      if(!card||card.type!=="creature")return;
      const row=Math.floor(index/SIZE);
      const validSide=state.active===1?row>=6:row<=2;
      if(isCore(index)||clicked||!validSide){log("Призывать можно на свободные клетки своей половины.");return;}
      if(card.cost>state.mana)return;
      state.units.push({id:state.nextUnitId++,owner:state.active,pos:index,hp:card.hp,attack:card.attack,icon:card.icon,moved:false,attacked:false});
      state.mana-=card.cost;
      log(playerName(state.active)+" призывает: "+card.name+".");
      state.hands[state.active].splice(state.selectedCard,1);
      state.selectedCard=null;
      render();return;
    }

    if(state.selectedUnit!==null){
      const unit=state.units.find(u=>u.pos===state.selectedUnit);
      if(unit&&ownsTurn(unit)){
        if(!unit.attacked&&clicked&&clicked.owner!==state.active&&neighbors(unit.pos).includes(index)){
          clicked.hp-=unit.attack;unit.attacked=true;
          log(playerName(state.active)+" атакует существо противника ("+unit.attack+" урона).");
          if(clicked.hp<=0){state.units=state.units.filter(u=>u.id!==clicked.id);log("Существо противника повержено.");}
          state.selectedUnit=null;render();return;
        }
        if(isCore(index)&&neighbors(unit.pos).includes(index)&&!unit.attacked){
          unit.attacked=true;addDamage(unit.attack);state.selectedUnit=null;render();return;
        }
        if(!clicked&&!isCore(index)&&neighbors(unit.pos).includes(index)&&!unit.moved){
          unit.pos=index;unit.moved=true;state.selectedUnit=null;
          log(playerName(state.active)+" перемещает существо.");render();return;
        }
      }
    }
    if(clicked&&ownsTurn(clicked)){state.selectedUnit=state.selectedUnit===index?null:index;render();}
    else {state.selectedUnit=null;render();}
  }

  function endTurn() {
    if(state.over)return;
    state.selectedCard=null;state.selectedUnit=null;
    state.active=state.active===1?2:1;
    if(state.active===1)state.round++;
    state.mana=3;
    state.units.filter(u=>u.owner===state.active).forEach(u=>{u.moved=false;u.attacked=false;});
    drawHand(state.active);
    log("Начинает ход "+playerName(state.active)+". Раунд "+state.round+".");
    render();
  }

  function reset() {
    state.coreHp=45;state.active=1;state.mana=3;state.damage={1:0,2:0};state.units=[];
    state.selectedCard=null;state.selectedUnit=null;state.nextUnitId=1;state.over=false;state.round=1;
    state.decks={1:shuffledPool(),2:shuffledPool()};drawHand(1);drawHand(2);
    $("log").innerHTML="";$("modal").classList.add("hidden");
    log("Матч начался. Игрок 1 делает первый ход.");render();
  }

  $("end-turn").addEventListener("click",endTurn);
  $("reset").addEventListener("click",reset);
  $("play-again").addEventListener("click",reset);
  log("Матч начался. Игрок 1 делает первый ход.");
  render();
})();