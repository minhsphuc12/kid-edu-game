// Touch games share the original score and navigation, with untimed rounds.
const playPack = (() => {
  const cards = [
    ['robot','🤖','Robot tìm đường'], ['pizza','🍕','Tiệm pizza'],
    ['memory','🃏','Lật thẻ trí nhớ'], ['shop','🛒','Siêu thị nhí'],
    ['pipes','💧','Nối đường ống'], ['paint','🎨','Phòng pha màu'],
    ['maze','🐰','Mê cung cà rốt'], ['clock','⏰','Đồng hồ của bé'],
    ['piano','🎹','Piano nhí'], ['spot','🔍','Tìm điểm khác biệt'],
    ['garden','🌱','Khu vườn của bé'], ['island','🏝️','Đảo kho báu']
  ].map(([id,icon,name]) => ({id,icon,name}));
  const games = {};
  const range = n => Array.from({length:n}, (_,i)=>i);
  const rand = n => Math.floor(Math.random()*n);
  function start(id, area) {
    const hard = currentAge === '7-8';
    function el(parent, text='', cls='', tag='div') {
      const node = document.createElement(tag);
      node.className = cls;
      node.textContent = text;
      parent.append(node);
      return node;
    }
    const root = el(area,'','play');
    root.lang = 'vi';
    el(root,`${hard?'🚀 7–8':'⭐ 5–6'} tuổi   ·   Màn ${qIndex+1}/${TOTAL_Q}`,'','small');
    const title = el(root);
    const hint = el(root,'','hint');
    hint.role = 'status';
    function box(cls='row',text='') {
      const node = el(root,text,cls);
      root.append(hint);
      return node;
    }
    function button(parent,text,fn,cls='') {
      const b = el(parent,text,cls,'button');
      b.onclick = () => {
        if (!canAns || !root.isConnected) return;
        hint.textContent = '';
        fn(b);
      };
      return b;
    }
    function grid(n) {
      const node = box('grid');
      node.style.gridTemplateColumns = `repeat(${n},1fr)`;
      return node;
    }
    function later(fn,ms) {
      setTimeout(()=>{ if(root.isConnected && canAns) fn(); },ms);
    }
    games[id]({hard,root,title,hint,box,el,button,grid,later});
  }

  const arrows = ['↑','→','↓','←'];
  function neighbor(i,d,n) {
    if ((d===1 && i%n===n-1) || (d===3 && i%n===0)) return -1;
    const j = i+[-n,1,n,-1][d];
    return j<0 || j>=n*n ? -1 : j;
  }
  // A randomized spanning tree gives a guaranteed route to the opposite corner.
  function route(n) {
    const seen = new Set();
    function walk(i) {
      seen.add(i);
      if(i===n*n-1) return [i];
      for(const d of shuffle(range(4))) {
        const j = neighbor(i,d,n);
        if(j<0 || seen.has(j)) continue;
        const tail = walk(j);
        if(tail) return [i,...tail];
      }
    }
    return walk(0);
  }
  function travel({hard,title,hint,box,el,button,grid,later}, robot) {
    const n = (hard?5:4) - (robot && qIndex<3?1:0);
    const path = route(n);
    const board = grid(n);
    const goal = n*n-1;
    const tiles = range(n*n).map(i=> {
      const wall = !path.includes(i) && Math.random()<0.78;
      return el(board,wall?'🌲':i===goal?(robot?'🔋':'🥕'):'',wall?'rock':'tile');
    });
    let pos=0, busy=false;
    const moves = [];
    const plan = robot ? box() : null;
    const avatar = robot?'🤖':'🐰';
    tiles[0].textContent=avatar;
    title.textContent=robot?'Xếp mũi tên rồi bấm Chạy để lấy pin!':'Dùng mũi tên đưa thỏ đến cà rốt!';
    function step(d) {
      const next = neighbor(pos,d,n);
      if(next<0 || tiles[next].className==='rock') {
        hint.textContent='Vướng rồi! Thử hướng khác nhé.';
        return false;
      }
      tiles[pos].textContent='·';
      pos=next;
      tiles[pos].textContent=avatar;
      if(pos===goal) onCorrect();
      return true;
    }
    function draw() { plan.textContent=moves.map(d=>arrows[d]).join(' ') || '…'; }
    const controls = box();
    arrows.forEach((a,d)=>button(controls,a,()=>{
      if(busy) return;
      if(!robot) return step(d);
      if(moves.length<n*n) moves.push(d);
      draw();
    }));
    if(robot) {
      draw();
      const row=box();
      button(row,'↶ Xóa',()=>{if(!busy){moves.pop();draw();}});
      button(row,'▶ Chạy',()=>{
        if(busy || !moves.length) return;
        busy=true;
        function run() {
          const ok=step(moves.shift());
          if(!ok) moves.length=0;
          draw();
          if(moves.length && pos!==goal) later(run,330);
          else busy=false;
        }
        run();
      },'go');
    }
  }
  games.robot = ctx=>travel(ctx,true);
  games.maze = ctx=>travel(ctx,false);

  games.pipes = ({hard,title,grid,el,button})=>{
    title.textContent='Chạm để xoay ống dẫn nước 💧 đến 🌻';
    const n=hard?5:3+(qIndex>=4);
    const board=grid(n), path=route(n);
    const ports=range(n*n).map(i=>{
      const k=path.indexOf(i);
      if(k<0) return [];
      return range(4).filter(d=>{
        const j=neighbor(i,d,n);
        return j===path[k-1] || j===path[k+1];
      });
    });
    const rotate = i=>{ ports[i]=ports[i].map(d=>(d+1)%4); };
    const cells=ports.map((p,i)=>{
      if(p.length!==2) return el(board,i===0?'💧':i===n*n-1?'🌻':'🌿');
      for(let j=rand(4);j>0;j--) rotate(i);
      return button(board,'',()=>{rotate(i);draw();});
    });
    function wetCount() {
      let k=1;
      while(k<path.length && ports[path[k-1]].some(d=>
        neighbor(path[k-1],d,n)===path[k] && ports[path[k]].includes((d+2)%4))) k++;
      return k;
    }
    function draw() {
      const wet=wetCount();
      const ends=['25 0','50 25','25 50','0 25'];
      path.slice(1,-1).forEach((i,k)=>{
        const color=k+1<wet?'#158add':'#8995ab';
        cells[i].innerHTML=`<svg viewBox="0 0 50 50"><path d="M${ends[ports[i][0]]} L25 25 L${ends[ports[i][1]]}" stroke="${color}" stroke-width="14" stroke-linejoin="round" fill="none"/></svg>`;
      });
      if(wet===path.length) onCorrect();
    }
    if(wetCount()===path.length) rotate(path[1]);
    draw();
  };

  games.memory = ({hard,title,grid,button,later})=>{
    title.textContent='Lật hai thẻ giống nhau để ghép đôi';
    const pairs=pickN([...'🐥🐙🐢🐬🦊🐰🐳🐸🐝🦋🐞🐼'],(hard?6:3)+(qIndex>=4?(hard?2:1):0));
    const board=grid(pairs.length===3?3:4);
    let first=null,locked=false,left=pairs.length;
    shuffle([...pairs,...pairs]).forEach(icon=>button(board,'?',b=>{
      if(locked || b.textContent!=='?') return;
      b.textContent=icon;
      if(!first) {first=b;return;}
      if(first.textContent===icon) {
        b.className=first.className='yes';
        first=null;
        if(!--left) onCorrect();
      } else {
        locked=true;
        later(()=>{first.textContent=b.textContent='?';first=null;locked=false;},800);
      }
    }));
  };
  function orders({hard,title,hint,box,button,el},pizza) {
    const items=pickN(pizza?['🍄','🍅','🥦','🫑','🍍']:['🍊','🍎','🍓','🥕','🍐'],hard?3:2);
    const wanted=items.map(()=>1+rand(hard?3:2));
    const prices=items.map(()=>pick([2,3,5,7]));
    const total=wanted.reduce((sum,count,i)=>sum+count*prices[i],0);
    const cash=total<=20?20:total<=50?50:100;
    title.textContent=pizza?'Chạm để thêm nhân theo đơn bánh':'Chọn hàng theo danh sách';
    const order=box();
    order.style.fontSize='21px';
    wanted.forEach((n,i)=>el(order,hard?`${n} × ${items[i]}`:items[i].repeat(n)));
    const basket=box(pizza?'pie':'scene');
    const choices=box(), actions=box(), cart=[];
    function draw(){
      basket.replaceChildren();
      if(!pizza && !cart.length) basket.textContent='🛒';
      cart.forEach(i=>el(basket,items[i],'','span'));
    }
    items.forEach((item,i)=>button(choices,item+(!pizza&&hard?' '+prices[i]+'.000đ':''),()=>{
      if(cart.length<9) cart.push(i);
      else hint.textContent='Đầy rồi! Bớt một món nhé.';
      draw();
    }));
    draw();
    button(actions,'↶ Bớt',()=>{cart.pop();draw();});
    button(actions,pizza?'🔥 Nướng':'Tính tiền',()=>{
      if(wanted.some((n,i)=>cart.filter(j=>j===i).length!==n)) {
        hint.textContent='Đếm lại từng loại nhé!';
        return;
      }
      if(pizza || !hard) return onCorrect();
      title.textContent=`Đưa ${cash}.000đ, con nhận lại bao nhiêu?`;
      order.textContent=wanted.map((n,i)=>`${n} × ${prices[i]}.000đ`).join(' + ');
      choices.remove();
      actions.replaceChildren();
      const change=cash-total;
      shuffle([change,change+1,change>=2?change-2:change+3]).forEach(v=>
        button(actions,(v?v+'.000':'0')+'đ',()=>v===change?onCorrect():hint.textContent='Lấy tiền đưa trừ tổng tiền hàng nhé.'));
    },'go');
  }
  games.pizza=ctx=>orders(ctx,true);
  games.shop=ctx=>orders(ctx,false);

  games.paint = ({hard,title,box,button,hint})=>{
    const colors=['#ef4848','#ffda29','#3685fd','#ffffff','#fc8b28','#a458cb','#4eba60','#faabc3','#fff39a','#91d7ff'];
    const names=['Đỏ','Vàng','Lam','Trắng','Cam','Tím','Xanh lá','Hồng','Vàng nhạt','Xanh da trời'];
    const recipes=['01','02','12','03','13','23'];
    const target=4+(qIndex+rand(3))%(hard?6:3);
    title.textContent='Pha hai màu khác nhau để tạo màu '+names[target].toLowerCase();
    const sample=box('scene',names[target]);
    const mix=box('scene','?');
    function color(node,i) {
      node.style.background=colors[i];
      node.style.color=[0,2,5].includes(i)?'white':'#253254';
    }
    color(sample,target);
    const palette=box();
    let first=null;
    range(hard?4:3).forEach(i=>color(button(palette,names[i],()=>{
      if(first===null || first===i) {
        first=i;
        color(mix,i);
        mix.textContent=names[i]+' + ?';
        return;
      }
      const result=4+recipes.indexOf([first,i].sort().join(''));
      color(mix,result);
      mix.textContent=names[result];
      if(result===target) onCorrect();
      else hint.textContent=`${names[first]} + ${names[i]} → ${names[result]}. Thử lại nhé!`;
      first=null;
    }),i));
  };

  games.clock = ({hard,title,box,button,hint})=>{
    let h=rand(12),m=0;
    const hour=(h+1+rand(11))%12, minute=hard?pick([15,30,45]):0;
    title.textContent=`Chỉnh đồng hồ đến ${hour||12}:${minute||'00'}`;
    const face=box();
    face.style.maxWidth='235px';
    function draw(){
      face.innerHTML=`<svg viewBox="-105 -105 210 210">
        <circle r="100" fill="white" stroke="#73ced1" stroke-width="9"/>
        ${range(12).map(i=>`<text x="${80*Math.sin(i*Math.PI/6)}" y="${6-80*Math.cos(i*Math.PI/6)}" text-anchor="middle">${i||12}</text>`).join('')}
        <path d="M0 0V-47" transform="rotate(${h*30+m/2})" stroke="#ed5464" stroke-width="9" stroke-linecap="round"/>
        <path d="M0 0V-68" transform="rotate(${m*6})" stroke="#2870ce" stroke-width="5" stroke-linecap="round"/>
        <circle r="6" fill="#293957"/></svg>`;
    }
    draw();
    const row=box();
    button(row,'🔴 +1 giờ',()=>{h=(h+1)%12;draw();});
    if(hard) button(row,'🔵 +15 phút',()=>{m+=15;if(m===60){m=0;h=(h+1)%12;}draw();});
    button(box(),'Xong ✓',()=>h===hour&&m===minute?onCorrect():hint.textContent='Kim đỏ chỉ giờ, kim xanh chỉ phút.','go');
  };

  let audio;
  function tone(i){
    const Audio=window.AudioContext||window.webkitAudioContext;
    if(!Audio) return;
    audio ||= new Audio();
    if(audio.state==='suspended') audio.resume();
    const osc=audio.createOscillator(), gain=audio.createGain();
    osc.frequency.value=[262,294,330,349,392,440,494][i];
    osc.connect(gain).connect(audio.destination);
    gain.gain.setValueAtTime(.24,audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(.001,audio.currentTime+.65);
    osc.start();osc.stop(audio.currentTime+.7);
  }
  games.piano = ({hard,title,box,button,el,later,hint})=>{
    const names=['Đô','Rê','Mi','Fa','Sol','La','Si'];
    const colors=['#ff9c9c','#ffc382','#ffe579','#98edb9','#96dbff','#b6bcff','#efbcff'];
    const count=hard?7:5;
    const song=range((hard?5:3)+(qIndex>=4)).map(()=>rand(count));
    title.textContent='Đàn theo dãy nốt từ trái sang phải';
    const strip=box(), piano=box(), actions=box();
    piano.style.gap='3px';
    let index=0, playing=false, free=false;
    const notes=song.map(i=>{
      const note=el(strip,names[i]);
      note.style.cssText=`background:${colors[i]};padding:5px;border-radius:8px`;
      return note;
    });
    function light(i){
      tone(i);
      keys[i].classList.add('lit');
      later(()=>keys[i].classList.remove('lit'),260);
    }
    const keys=range(count).map(i=>{
      const key=button(piano,names[i],()=>{
        if(playing) return;
        light(i);
        if(free) return;
        if(i!==song[index]) {hint.textContent='Thử nốt '+names[song[index]]+' nhé!';return;}
        notes[index++].textContent='✓';
        if(index===song.length) onCorrect();
      },'note');
      key.style.background=colors[i];
      return key;
    });
    button(actions,'▶ Nghe',()=>{
      if(playing) return;
      playing=true;
      light(song[0]);
      song.slice(1).forEach((i,k)=>later(()=>light(i),500*(k+1)));
      later(()=>playing=false,500*song.length);
    });
    button(actions,'Tự chơi',b=>{
      free=!free;
      b.textContent=free?'Theo mẫu':'Tự chơi';
      title.textContent=free?'Con hãy chơi một bản nhạc!':'Đàn theo dãy nốt từ trái sang phải';
      strip.style.display=free?'none':'flex';
    });
  };

  games.spot = ({hard,title,hint,box,el,button})=>{
    const n=hard?5:4;
    const pairs=['🍊🍎','🌻🌼','🐶🐱','🦊🐯','🌲🌳','🐤🐥','🍏🍐','🚙🚗','🐝🦋','🌞🌝','🐳🐬','⚽🏀'].map(s=>[...s]);
    const diff=new Set(pickN(range(n*3),hard?4:2));
    const top=box('pictures'), bottom=box('pictures');
    top.style.gridTemplateColumns=bottom.style.gridTemplateColumns=`repeat(${n},1fr)`;
    function update(){title.textContent=`Chạm vào ${diff.size} điểm khác ở hình dưới`;}
    update();
    range(n*3).forEach(i=>{
      const [a,b]=shuffle([...pick(pairs)]);
      el(top,a);
      button(bottom,diff.has(i)?b:a,cell=>{
        if(cell.disabled) return;
        if(!diff.delete(i)){hint.textContent='Ô này giống nhau rồi.';return;}
        cell.className='yes';cell.disabled=true;
        if(!diff.size) onCorrect();else update();
      });
    });
  };
  games.garden = ({hard,title,hint,box,button})=>{
    const crops=['🌻','🍅','🌽','🍓'];
    const crop=pick(crops);
    const scene=box('scene'), goal=box(), levels=box(), actions=box();
    let stage=0,water=0,sun=0,wantWater,wantSun;
    function draw(){
      scene.textContent='🌿  '+['🟤','🌱','🪴','🌼',crop][stage]+'  🌿';
      levels.textContent=`Đang có   💧 × ${water}   ☀️ × ${sun}`;
    }
    function next(){
      actions.replaceChildren();
      water=sun=0;
      draw();
      if(stage===4){title.textContent='Thu hoạch thành công!';goal.textContent=crop;return onCorrect();}
      wantWater=1+rand(hard?4:2);
      wantSun=1+rand(hard?3:2);
      if(hard){water=rand(wantWater+1);sun=rand(wantSun);}
      title.textContent=`Trồng ${crop} · Ngày ${stage}/3`;
      goal.textContent='Cây cần '+ '💧'.repeat(wantWater)+'  '+'☀️'.repeat(wantSun);
      draw();
      button(actions,'💧 Tưới',()=>{water=Math.min(5,water+1);draw();});
      button(actions,'☀️ Nắng',()=>{sun=Math.min(4,sun+1);draw();});
      button(actions,'↺',()=>{water=sun=0;draw();});
      button(boxForDay,'🌙 Qua ngày',()=>{
        if(water!==wantWater || sun!==wantSun){
          hint.textContent=water>wantWater || sun>wantSun?'Dư rồi! Bấm ↺ để làm lại.':'Thêm '+(water<wantWater?'💧':'☀️')+' nhé!';
          return;
        }
        boxForDay.replaceChildren();
        stage++;next();
      },'go');
    }
    const boxForDay=box();
    title.textContent='Gieo hạt để trồng '+crop;
    scene.textContent='🌳   🟫   🌳';
    button(actions,'🌰 Gieo hạt',()=>{stage++;next();},'go');
  };

  games.island = ({hard,title,hint,box,grid,button})=>{
    const n=hard?5:4;
    const board=grid(n), clue=box(), answers=box();
    board.style.background='#86ddf2';
    let pos=rand(n*n), leg=0, dest, locked=false;
    const cells=range(n*n).map(i=>{
      const cell=button(board,pick(['🌴','🐚','🌺','🦀','🥥']),()=>{
        if(locked) return;
        if(i!==dest){hint.textContent='Đếm từng ô từ lá cờ nhé!';return;}
        cells[pos].textContent='👣';
        pos=i;
        leg++;
        if(leg<3) return map();
        locked=true;
        cell.textContent='🔒';
        title.textContent='Tìm đúng chìa khóa mở rương!';
        const a=1+rand(hard?30:5), b=1+rand(hard?20:4);
        clue.textContent=hard?`${a} + ${b} = ?`:'💎'.repeat(a)+' + '+'💎'.repeat(b);
        shuffle([a+b,a+b+1,a+b-1]).forEach(v=>button(answers,'🔑 '+v,()=>{
          if(v!==a+b){hint.textContent='Chìa này chưa khớp. Con tính lại nhé!';return;}
          cell.textContent='💰';onCorrect();
        }));
      });
      cell.style.background='#ffedb9';
      return cell;
    });
    function map(){
      title.textContent=`Chặng ${leg+1}/3 · Từ 🚩, chạm ô đích`;
      cells[pos].textContent='🚩';
      const visited=new Set([pos]), steps=[];
      dest=pos;
      for(let k=0;k<(hard?5:2);k++){
        const options=range(4).filter(d=>neighbor(dest,d,n)>=0 && !visited.has(neighbor(dest,d,n)));
        if(!options.length) break;
        const d=pick(options);
        steps.push(arrows[d]);
        dest=neighbor(dest,d,n);
        visited.add(dest);
      }
      clue.style.fontSize='28px';
      clue.textContent=steps.join('  ');
    }
    map();
  };
  return {cards,games,start};
})();
