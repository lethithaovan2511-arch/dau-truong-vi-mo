const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const PORT = Number(process.env.PORT || 3000);
const rooms = new Map();

const cases = [
  { title:'The After-Hours Money Market', difficulty:'Easy', reward:150, icon:'🏦', brief:'The central bank holds the money supply at $500B. Money demand slopes downward and intersects money supply at an interest rate of 4%.', task:'Explain why 4% is the equilibrium interest rate. What happens if the current rate is above equilibrium, and how do bond prices move?', answerKey:'Equilibrium is where MS = MD, at r*=4%. If r>r*, MS>MD: people buy bonds, bond prices rise, and the interest rate falls toward equilibrium.', shop:[{id:'chart',name:'Money-market chart',cost:15,hint:'Equilibrium is the MS–MD intersection. MS is vertical; MD slopes downward.'},{id:'bond',name:'Bond-market brief',cost:20,hint:'An excess money supply prompts bond purchases; bond prices rise and rates fall.'},{id:'coach',name:'Market analyst',cost:30,hint:'Compare the current rate with r*, then identify excess money supply or demand.'}]},
  { title:'The Shopping Basket Gets Pricier', difficulty:'Medium', reward:190, icon:'🛒', brief:'The overall price level rises, so households need to hold more money for transactions. The money supply does not change.', task:'Predict how money demand and the equilibrium interest rate change. Then trace the effects on borrowing, private investment, and aggregate demand.', answerKey:'A higher price level shifts MD right. With MS fixed, the equilibrium rate rises; borrowing becomes more expensive, investment falls, and aggregate demand decreases.', shop:[{id:'prices',name:'Updated price index',cost:20,hint:'A higher P increases transaction demand for money.'},{id:'credit',name:'Credit-market report',cost:25,hint:'MD shifts right while MS stays fixed, so r rises.'},{id:'analyst',name:'Banking analyst',cost:35,hint:'Trace r↑ → borrowing costs↑ → private investment↓.'}]},
  { title:'Cash Injection for Main Street', difficulty:'Easy', reward:160, icon:'🚑', brief:'The economy is slowing and stores are quiet. The central bank is considering buying bonds to increase the money supply.', task:'Recommend a monetary policy and explain the chain from money supply to interest rates, investment, and aggregate demand.', answerKey:'Expansionary monetary policy raises MS, lowers r, encourages borrowing and investment, and shifts AD right to support output and employment.', shop:[{id:'policy',name:'Policy card',cost:15,hint:'Open-market bond purchases increase the money supply.'},{id:'rate',name:'Rate bulletin',cost:20,hint:'A higher MS lowers the equilibrium interest rate.'},{id:'business',name:'Business survey',cost:30,hint:'Lower rates encourage investment; AD shifts right.'}]},
  { title:'Tap the Brakes on a Price Surge', difficulty:'Medium', reward:200, icon:'🧯', brief:'Inflation is accelerating while aggregate demand is above potential output. Policymakers want to cool the economy.', task:'Choose a monetary-policy direction, describe the money-market change, and explain one benefit and one risk.', answerKey:'Contractionary policy reduces MS, raises r, and lowers borrowing, investment, and AD. It eases price pressure but can weaken output and employment.', shop:[{id:'inflation',name:'Inflation briefing',cost:20,hint:'The priority is to reduce aggregate-demand and inflation pressure.'},{id:'money',name:'Money-supply file',cost:25,hint:'Contractionary policy shifts MS left and raises r.'},{id:'tradeoff',name:'Trade-off memo',cost:35,hint:'Mention both lower inflation pressure and weaker output/jobs.'}]},
  { title:'Metro Line Multiplier', difficulty:'Medium', reward:210, icon:'🚇', brief:'The government spends $100B on a new metro line. Contractors hire workers, buy materials, and pay wages.', task:'Explain why the total GDP effect may exceed the initial spending. Show or describe at least two follow-on rounds of spending.', answerKey:'Public spending becomes income for contractors and workers. Their consumption creates income for shops and other firms. The multiplier can raise total AD/GDP beyond the initial amount, depending on MPC and leakages.', shop:[{id:'contract',name:'Metro contract',cost:20,hint:'The initial outlay becomes revenue and income for contractors.'},{id:'household',name:'Household survey',cost:25,hint:'People spend part of the extra income they receive.'},{id:'supply',name:'Supplier map',cost:35,hint:'Each spending round becomes income for another business.'}]},
  { title:'Stimulus Math Sprint', difficulty:'Hard', reward:270, icon:'🧮', brief:'The economy has MPC = 0.6. Congress raises government spending by $15B. Assume investment and net exports stay fixed and there is no crowding out.', task:'Calculate the spending multiplier and predicted change in output. Show the formula so another team can check your work.', answerKey:'k=1/(1−MPC)=1/0.4=2.5. ΔY=k×ΔG=2.5×15=$37.5B.', shop:[{id:'formula',name:'Formula sheet',cost:20,hint:'In the simple model, k=1/(1−MPC).'},{id:'numbers',name:'MPC data card',cost:25,hint:'MPC=0.6, so 1−MPC=0.4.'},{id:'calculator',name:'Policy calculator',cost:35,hint:'Calculate k first, then multiply by ΔG.'}]},
  { title:'The Tax-Cut Ticket', difficulty:'Hard', reward:260, icon:'🎟️', brief:'The government is considering a household tax cut. Some people see it as permanent; others expect it to be temporary.', task:'Explain the effects on disposable income and consumption. Compare the AD shift if households expect a permanent rather than temporary tax cut.', answerKey:'A tax cut raises disposable income. Households consume the MPC share and save the rest. A permanent cut usually creates a larger consumption increase and rightward AD shift; uncertainty makes a temporary cut less powerful.', shop:[{id:'survey',name:'MPC survey',cost:20,hint:'Households split extra income between consumption and saving.'},{id:'expectations',name:'Expectations report',cost:25,hint:'Beliefs about permanence affect household spending decisions.'},{id:'ad',name:'Aggregate-demand chart',cost:35,hint:'Higher consumption shifts AD right; a permanent cut usually has a larger effect.'}]},
  { title:'Stimulus, Crowding Out & Policy Lags', difficulty:'Hard', reward:300, icon:'⏱️', brief:'The government raises spending to fight a recession. Higher income lifts money demand while MS stays fixed, pushing rates and borrowing costs up. New projects also take months to roll out.', task:'Explain crowding out and policy lags. Recommend an automatic stabilizer that can support households while projects are still underway.', answerKey:'Higher G lifts AD and income; income raises money demand. With MS fixed, r rises and private investment falls, offsetting part of G. Fiscal policy takes months or longer to roll out. Meanwhile, unemployment benefits rise and income taxes fall automatically, helping stabilize disposable income.', shop:[{id:'income',name:'Policy-transmission map',cost:20,hint:'G↑ raises AD, income, and money demand; with MS fixed, r↑ and private investment↓.'},{id:'loan',name:'Project-lag timeline',cost:25,hint:'Fiscal projects can take months or longer; monetary policy also has a transmission lag.'},{id:'factory',name:'Automatic-stabilizer file',cost:35,hint:'Unemployment benefits rise and income taxes fall automatically in a downturn.'}]}
];

const specialCards = [
  { title:'Case Remix', detail:'Swap your case with another team. The reward difference moves between your wallets.' },
  { title:'Double Down', detail:'Double every dollar in your team wallet.' },
  { title:'Market Shock', detail:'Choose a rival team. Their wallet is cut in half.' },
  { title:'Hostile Takeover', detail:'Choose a rival and transfer up to $50B from their wallet to yours.' },
  { title:'Full House Bonus', detail:'Gain $10B for every member of your team.' },
  { title:'Wallet Swap', detail:'Swap your entire wallet with another team.' },
  { title:'Emergency Funding', detail:'Add $100B to your team wallet.' }
];
const startingPurses = [180, 220, 280, 350, 440, 550, 680, 820];

const json = (res, status, data) => {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(data));
};
const bodyOf = req => new Promise((resolve, reject) => {
  let text = '';
  req.on('data', chunk => { text += chunk; if (text.length > 20000) reject(new Error('Request is too large.')); });
  req.on('end', () => { try { resolve(JSON.parse(text || '{}')); } catch { reject(new Error('Invalid request data.')); } });
});
const shortCode = () => crypto.randomBytes(3).toString('hex').toUpperCase();
const clean = (s, n = 24) => String(s || '').trim().replace(/[<>]/g, '').slice(0, n);
const isHost = (room, id) => room.hostId === id;
const teamForPlayer = (room, id) => room.players.get(id)?.teamId ? room.teams.find(t => t.id === room.players.get(id).teamId) : null;
const eligibleCaseTeams = room => room.teams.filter(t => !t.caseId);
const eligibleSpecialTeams = room => room.teams.filter(t => t.balance >= 100 && t.specialCards.length === 0);

function view(room, viewerId) {
  const admin = isHost(room, viewerId);
  const player = room.players.get(viewerId);
  const myTeam = player?.teamId ? room.teams.find(t => t.id === player.teamId) : null;
  const myCase = myTeam?.caseId ? cases[myTeam.caseId - 1] : null;
  const caseAssigned = ['build', 'specialAuction', 'specialUse', 'final'].includes(room.phase);
  const specialRevealed = room.phase === 'final';
  const caseCurrent = room.phase === 'caseAuction' ? {
    lot: room.caseLot + 1, total: 8, eligibleCount: eligibleCaseTeams(room).length,
    case: (({ title, difficulty, reward, icon, brief, task }) => ({ title, difficulty, reward, icon, brief, task }))(cases[room.caseLot]),
    currentBid: room.caseBid?.bid || 0,
    currentBidTeam: room.caseBid ? room.teams.find(t => t.id === room.caseBid.teamId)?.name : null,
    minimumNextBid: room.caseBid ? room.caseBid.bid + 10 : 10,
    bidHistory: room.caseBidHistory.map(x => ({ teamName: room.teams.find(t => t.id === x.teamId)?.name, bid: x.bid })),
    eligible: myTeam ? !myTeam.caseId : false,
    maxBid: myTeam ? Math.max(0, myTeam.balance - 90) : 0
  } : null;
  const specialCurrent = room.phase === 'specialAuction' ? {
    lot: room.specialLot + 1, total: 7, eligibleCount: eligibleSpecialTeams(room).length,
    currentBid: room.specialBid?.bid || 0,
    currentBidTeam: room.specialBid ? room.teams.find(t => t.id === room.specialBid.teamId)?.name : null,
    minimumNextBid: room.specialBid ? room.specialBid.bid + 10 : 10,
    completedLots: room.specialLot,
    eligible: myTeam ? myTeam.balance >= 100 && myTeam.specialCards.length === 0 : false,
    maxBid: myTeam ? myTeam.balance : 0
  } : null;
  const currentCard = room.phase === 'specialUse' ? room.specialCards[room.specialUseIndex] : null;
  const publicTeams = room.teams.map(t => ({
    id: t.id, name: t.name, members: t.members.size,
    memberNames: [...t.members.values()].map(m => m.name),
    hasCase: Boolean(t.caseId), caseNumber: caseAssigned ? t.caseId : null,
    solved: t.solved, answerSubmitted: Boolean(t.answerSubmission),
    caseBidSubmitted: room.phase === 'caseAuction' ? room.caseBid?.teamId === t.id : false,
    specialBidSubmitted: room.phase === 'specialAuction' ? room.specialBid?.teamId === t.id : false
  }));
  const teamPrivate = myTeam ? {
    id: myTeam.id, name: myTeam.name, balance: myTeam.balance, caseId: caseAssigned ? myTeam.caseId : null,
    case: caseAssigned && myCase ? { ...myCase, answerKey: undefined, shop: myCase.shop.map(item => ({ id: item.id, name: item.name, cost: item.cost, purchased: myTeam.purchases.has(item.id), hint: myTeam.purchases.has(item.id) ? item.hint : undefined })) } : null,
    purchases: [...myTeam.purchases], answer: myTeam.answer, feedback: myTeam.feedback,
    solved: myTeam.solved, members: [...myTeam.members.values()].map(m => m.name),
    usedSpecial: myTeam.usedSpecial
  } : null;
  const adminTeams = admin ? room.teams.map(t => ({
    id: t.id, name: t.name, balance: t.balance,
    caseId: t.caseId, caseTitle: t.caseId ? cases[t.caseId - 1].title : null,
    difficulty: t.caseId && caseAssigned ? cases[t.caseId - 1].difficulty : null,
    solved: t.solved, answer: t.answer, answerSubmission: t.answerSubmission,
    feedback: t.feedback, purchases: [...t.purchases], members: [...t.members.values()].map(m => m.name)
  })) : null;
  const caseHistory = room.caseHistory.map(x => ({ lot: x.lot, teamId: x.teamId, teamName: room.teams.find(t => t.id === x.teamId)?.name, bid: x.bid }));
  const specialHistory = specialRevealed ? room.specialCards.map(x => ({ lot: x.lot, teamId: x.teamId, teamName: x.teamId ? room.teams.find(t => t.id === x.teamId)?.name : null, bid: x.bid, title: x.teamId ? specialCards[x.cardId].title : null })) : [];
  const revealedSpecials = specialRevealed ? room.specialCards.filter(x => x.teamId).map(x => ({ lot: x.lot, cardId: x.cardId, teamId: x.teamId, teamName: room.teams.find(t => t.id === x.teamId)?.name, card: specialCards[x.cardId] })) : [];
  const currentEffect = currentCard?.teamId && (admin || currentCard.teamId === myTeam?.id) ? { lot: currentCard.lot, teamId: currentCard.teamId, teamName: room.teams.find(t => t.id === currentCard.teamId)?.name, cardId: currentCard.cardId, card: specialCards[currentCard.cardId], isMine: currentCard.teamId === myTeam?.id } : null;
  const final = room.phase === 'final' ? room.teams.map(t => ({ id: t.id, name: t.name, members: t.members.size, balance: t.balance, caseTitle: t.caseId ? cases[t.caseId - 1].title : null })).sort((a, b) => b.balance - a.balance) : null;
  return {
    code: room.code, phase: room.phase, hostId: room.hostId, isHost: admin,
    round: room.caseLot + 1, caseLot: caseCurrent, specialLot: specialCurrent,
    you: player ? { id: viewerId, name: player.name, teamId: player.teamId, teamName: myTeam?.name || null, isHost: false } : { id: viewerId, name: 'Host', isHost: admin },
    teams: publicTeams, myTeam: teamPrivate, hostTeams: adminTeams,
    caseHistory, specialHistory, specialCards: revealedSpecials, currentEffect,
    answerReviews: admin && room.phase === 'build' ? room.teams.filter(t => t.answerSubmission).map(t => ({ teamId: t.id, teamName: t.name, caseTitle: cases[t.caseId - 1].title, answer: t.answerSubmission, answerKey: cases[t.caseId - 1].answerKey, purchases: [...t.purchases] })) : [],
    caseSolvedCount: room.teams.filter(t => t.solved).length,
    final, specialActions: room.phase === 'final' ? room.specialActions : []
  };
}

function resolveCaseLot(room) {
  const winner = room.caseBid ? room.teams.find(t => t.id === room.caseBid.teamId) : null;
  if (winner) {
    winner.balance -= room.caseBid.bid;
    winner.caseId = room.caseLot + 1;
    room.caseHistory.push({ lot: room.caseLot + 1, teamId: winner.id, bid: room.caseBid.bid });
  }
  room.caseBid = null; room.caseBidHistory = [];
  room.caseLot += 1;
  if (room.caseLot >= 8) room.phase = 'build';
}

function resolveSpecialLot(room) {
  const winner = room.specialBid ? room.teams.find(t => t.id === room.specialBid.teamId) : null;
  const cardId = room.specialLot;
  if (winner) {
    winner.balance -= room.specialBid.bid;
    winner.specialCards.push(cardId);
  }
  room.specialCards.push({ lot: room.specialLot + 1, cardId, teamId: winner?.id || null, bid: winner ? room.specialBid.bid : 0 });
  room.specialBid = null; room.specialBidHistory = [];
  room.specialLot += 1;
  if (room.specialLot >= 7) {
    room.phase = 'specialUse';
    room.specialUseIndex = 0;
    skipUnownedSpecials(room);
  }
}

function skipUnownedSpecials(room) {
  while (room.specialUseIndex < room.specialCards.length && !room.specialCards[room.specialUseIndex].teamId) room.specialUseIndex += 1;
  if (room.specialUseIndex >= room.specialCards.length) room.phase = 'final';
}

async function handle(req, res) {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  if (req.method === 'OPTIONS') { res.writeHead(204, { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Allow-Methods': 'GET,POST,OPTIONS' }); return res.end(); }
  if (req.method === 'GET' && url.pathname === '/api/health') return json(res, 200, { ok: true });
  if (req.method === 'POST' && url.pathname === '/api/rooms') {
    const body = await bodyOf(req); const name = clean(body.hostName || 'Host');
    let code; do { code = shortCode(); } while (rooms.has(code));
    const hostId = crypto.randomUUID();
    const teams = Array.from({ length: 8 }, (_, i) => ({
      id: crypto.randomUUID(), name: `Team ${i + 1}`, members: new Map(),
      balance: null, caseId: null, purchases: new Set(), answer: '', answerSubmission: '', feedback: '',
      solved: false, usedSpecial: false, specialCards: []
    }));
    const room = { code, hostId, phase: 'lobby', players: new Map([[hostId, { name, teamId: null }]]), teams,
      caseLot: 0, caseBid: null, caseBidHistory: [], caseHistory: [], specialLot: 0, specialBid: null, specialBidHistory: [], specialCards: [],
      specialUseIndex: 0, specialActions: [] };
    rooms.set(code, room);
    return json(res, 201, { code, hostId });
  }
  const join = url.pathname.match(/^\/api\/rooms\/([A-Z0-9]+)\/join$/);
  if (req.method === 'POST' && join) {
    const body = await bodyOf(req); const room = rooms.get(join[1]);
    if (!room || room.phase !== 'lobby') return json(res, 404, { error: 'Room not found or the game has already started.' });
    const team = room.teams.find(t => t.id === body.teamId);
    const name = clean(body.name);
    if (!team) return json(res, 400, { error: 'Choose a team to join.' });
    if (!name) return json(res, 400, { error: 'Enter your nickname first.' });
    if (team.members.size === 0) {
      const teamName = clean(body.teamName);
      if (!teamName) return json(res, 400, { error: 'Give your new team a name.' });
      if (room.teams.some(t => t.id !== team.id && t.name.toLowerCase() === teamName.toLowerCase())) return json(res, 409, { error: 'That team name is already taken.' });
      team.name = teamName;
    }
    const id = crypto.randomUUID(); team.members.set(id, { name }); room.players.set(id, { name, teamId: team.id });
    return json(res, 201, { id, teamId: team.id, teamName: team.name });
  }

  const roomGet = url.pathname.match(/^\/api\/rooms\/([A-Z0-9]+)$/);
  if (req.method === 'GET' && roomGet) {
    const room = rooms.get(roomGet[1]); const id = url.searchParams.get('id');
    if (!room) return json(res, 404, { error: 'Room not found.' });
    if (!id) {
      if (room.phase === 'final') return json(res, 200, view(room, null));
      return json(res, 200, { code: room.code, phase: room.phase, teams: room.teams.map(t => ({ id: t.id, name: t.name, members: t.members.size })) });
    }
    if (!room.players.has(id)) return json(res, 404, { error: 'Room or player session not found.' });
    return json(res, 200, view(room, id));
  }

  const route = url.pathname.match(/^\/api\/rooms\/([A-Z0-9]+)\/(start|case-bid|resolve-case|buy|answer|review|special-bid|resolve-special|use-special)$/);
  if (req.method === 'POST' && route) {
    const [, code, action] = route; const room = rooms.get(code); const body = await bodyOf(req);
    if (!room || !room.players.has(body.id)) return json(res, 404, { error: 'Room or player session not found.' });
    const actor = room.players.get(body.id); const team = teamForPlayer(room, body.id); const host = isHost(room, body.id);
    const fail = (status, error) => json(res, status, { error });
    if (['start', 'resolve-case', 'review', 'resolve-special'].includes(action) && !host) return fail(403, 'Only the host can do that.');
    if (action === 'start') {
      if (room.phase !== 'lobby') return fail(409, 'The game has already started.');
      if (room.teams.some(t => t.members.size === 0)) return fail(409, 'Every team needs at least one player before the game can start.');
      const shuffled = [...startingPurses].sort(() => Math.random() - 0.5);
      room.teams.forEach((t, i) => { t.balance = shuffled[i]; });
      room.phase = 'caseAuction'; room.caseLot = 0;
    }
    if (action === 'case-bid') {
      if (room.phase !== 'caseAuction' || !team || team.caseId) return fail(409, 'Your team is no longer eligible to bid on this case.');
      if (room.caseBid?.teamId === team.id) return fail(409, 'Your team is leading. Wait for another bid or ask the host to close the lot.');
      const bid = Number(body.bid);
      const min = room.caseBid ? room.caseBid.bid + 10 : 10;
      if (!Number.isSafeInteger(bid) || bid < min || bid > team.balance - 90) return fail(400, `Bid between ${min} and ${Math.max(0, team.balance - 90)}B. Keep at least $90B for case expenses.`);
      room.caseBid = { teamId: team.id, bid }; room.caseBidHistory.push({ teamId: team.id, bid });
    }
    if (action === 'resolve-case') {
      if (room.phase !== 'caseAuction') return fail(409, 'The case auction is not active.');
      if (!room.caseBid) return fail(409, 'At least one bid is required before closing this case.');
      resolveCaseLot(room);
    }
    if (action === 'buy') {
      if (room.phase !== 'build' || !team || !team.caseId || team.solved || team.answerSubmission) return fail(409, 'You cannot buy a hint right now.');
      const item = cases[team.caseId - 1].shop.find(x => x.id === body.itemId);
      if (!item || team.purchases.has(item.id)) return fail(400, 'That hint is invalid or already purchased.');
      if (team.balance < item.cost) return fail(400, 'Your team wallet cannot afford this hint.');
      team.balance -= item.cost; team.purchases.add(item.id);
    }
    if (action === 'answer') {
      if (room.phase !== 'build' || !team || !team.caseId || team.solved || team.answerSubmission) return fail(409, 'You cannot submit a solution right now.');
      const c = cases[team.caseId - 1]; const answer = clean(body.answer, 5000);
      if (answer.length < 30) return fail(400, 'Your answer needs at least 30 characters so the host can review it.');
      team.answer = answer; team.answerSubmission = answer; team.feedback = '';
    }
    if (action === 'review') {
      if (room.phase !== 'build') return fail(409, 'The game is not in the case-review phase.');
      const target = room.teams.find(t => t.id === body.teamId);
      if (!target?.answerSubmission || target.solved) return fail(409, 'This team has no solution waiting for review.');
      if (body.approved) { target.solved = true; target.balance += cases[target.caseId - 1].reward; target.answerSubmission = ''; target.feedback = 'Approved! Your team received the case reward.'; }
      else { target.answerSubmission = ''; target.answer = ''; target.feedback = clean(body.feedback || 'Please add more reasoning and submit again.', 300); }
      if (room.teams.every(t => t.solved)) { room.phase = 'specialAuction'; room.specialLot = 0; room.specialBid = null; room.specialBidHistory = []; }
    }
    if (action === 'special-bid') {
      if (room.phase !== 'specialAuction' || !team || team.balance < 100 || team.specialCards.length > 0) return fail(409, 'You need at least $100B and must not have won a special effect yet. Each team can win only one.');
      if (room.specialBid?.teamId === team.id) return fail(409, 'Your team is leading. Wait for another bid or ask the host to close the lot.');
      const bid = Number(body.bid);
      const min = room.specialBid ? room.specialBid.bid + 10 : 10;
      if (!Number.isSafeInteger(bid) || bid < min || bid > team.balance) return fail(400, `Bid between ${min} and ${team.balance}B.`);
      room.specialBid = { teamId: team.id, bid }; room.specialBidHistory.push({ teamId: team.id, bid });
    }
    if (action === 'resolve-special') {
      if (room.phase !== 'specialAuction') return fail(409, 'The mystery auction is not active.');
      if (!room.specialBid && eligibleSpecialTeams(room).length) return fail(409, 'At least one bid is required before closing this mystery lot.');
      resolveSpecialLot(room);
    }
    if (action === 'use-special') {
      if (room.phase !== 'specialUse' || !team) return fail(409, 'You cannot use a mystery effect right now.');
      const card = room.specialCards[room.specialUseIndex];
      if (!card || card.teamId !== team.id) return fail(403, 'The current effect belongs to another team.');
      const target = room.teams.find(t => t.id === body.targetTeamId);
      const otherTarget = target && target.id !== team.id;
      switch (card.cardId) {
        case 0: {
          if (!otherTarget || !team.caseId || !target.caseId) return fail(400, 'Choose another team with an assigned case.');
          const ownCase = team.caseId; const theirCase = target.caseId;
          const difference = cases[theirCase - 1].reward - cases[ownCase - 1].reward;
          if ((difference > 0 && target.balance < difference) || (difference < 0 && team.balance < -difference)) return fail(409, 'A team cannot cover the reward difference for this case swap.');
          team.balance += difference; target.balance -= difference;
          team.caseId = theirCase; target.caseId = ownCase;
          room.specialActions.push(`${team.name} swapped cases with ${target.name}; the reward difference was transferred.`);
          break;
        }
        case 1: team.balance *= 2; room.specialActions.push(`${team.name} doubled its wallet.`); break;
        case 2:
          if (!otherTarget) return fail(400, 'Choose another team.');
          target.balance = Math.floor(target.balance / 2); room.specialActions.push(`${team.name} cut ${target.name}'s wallet in half.`); break;
        case 3:
          if (!otherTarget) return fail(400, 'Choose another team.');
          { const amount = Math.min(50, target.balance); target.balance -= amount; team.balance += amount; room.specialActions.push(`${team.name} transferred ${amount}B from ${target.name}.`); }
          break;
        case 4: { const bonus = team.members.size * 10; team.balance += bonus; room.specialActions.push(`${team.name} received a team-size bonus of ${bonus}B.`); break; }
        case 5:
          if (!otherTarget) return fail(400, 'Choose another team.');
          [team.balance, target.balance] = [target.balance, team.balance]; room.specialActions.push(`${team.name} swapped wallets with ${target.name}.`); break;
        case 6: team.balance += 100; room.specialActions.push(`${team.name} received $100B in emergency funding.`); break;
      }
      team.usedSpecial = true; room.specialUseIndex += 1; skipUnownedSpecials(room);
    }
    return json(res, 200, view(room, body.id));
  }
  if (req.method === 'GET' && url.pathname === '/') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
    return fs.createReadStream(path.join(__dirname, 'index.html')).pipe(res);
  }
  return json(res, 404, { error: 'Page not found.' });
}

http.createServer((req, res) => handle(req, res).catch(error => json(res, 500, { error: error.message || 'Server error.' })))
  .listen(PORT, '0.0.0.0', () => console.log(`Macro Auction is running at http://localhost:${PORT}`));
