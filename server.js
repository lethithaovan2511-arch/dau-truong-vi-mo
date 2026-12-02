const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const PORT = Number(process.env.PORT || 3000);
const rooms = new Map();

const cases = [
  {
    title: 'Chợ tiền lúc tan ca', difficulty: 'Dễ', reward: 150, icon: '🏦', minPurchases: 2,
    brief: 'Ngân hàng trung ương giữ cung tiền ở mức 500 tỷ. Trên đồ thị, đường cầu tiền dốc xuống và giao với cung tiền tại lãi suất 4%.',
    task: 'Giải thích vì sao 4% là lãi suất cân bằng. Điều gì xảy ra nếu lãi suất đang cao hơn mức cân bằng, và giá trái phiếu biến động ra sao?',
    answerKey: 'Cân bằng tại MS = MD, tức giao điểm cho r*=4%. Nếu r>r*, MS>MD: người dân mua trái phiếu, giá trái phiếu tăng và lãi suất giảm về cân bằng.',
    shop: [
      { id: 'chart', name: 'Đồ thị thị trường tiền', cost: 15, hint: 'Cân bằng nằm tại giao điểm MS và MD. MS thẳng đứng, MD dốc xuống.' },
      { id: 'bond', name: 'Bản tin trái phiếu', cost: 20, hint: 'Khi dư cung tiền, người dân mua trái phiếu; giá trái phiếu tăng và lãi suất giảm.' },
      { id: 'coach', name: 'Chuyên gia thị trường', cost: 30, hint: 'Hãy so sánh lãi suất hiện tại với r* rồi xác định đang dư cung hay dư cầu tiền.' }
    ]
  },
  {
    title: 'Giỏ hàng đắt lên', difficulty: 'Vừa', reward: 190, icon: '🛒', minPurchases: 2,
    brief: 'Mức giá chung tăng khiến các hộ gia đình cần giữ nhiều tiền hơn cho giao dịch. Cung tiền chưa đổi.',
    task: 'Dự đoán đường cầu tiền và lãi suất cân bằng thay đổi thế nào. Từ đó mô tả tác động đến vay vốn, đầu tư tư nhân và tổng cầu.',
    answerKey: 'Mức giá tăng làm MD dịch phải. Với MS cố định, lãi suất cân bằng tăng; vay vốn đắt hơn, đầu tư giảm và lượng tổng cầu giảm.',
    shop: [
      { id: 'prices', name: 'Bảng giá mới', cost: 20, hint: 'Mức giá P tăng làm nhu cầu nắm giữ tiền giao dịch tăng.' },
      { id: 'credit', name: 'Hồ sơ tín dụng', cost: 25, hint: 'MD dịch phải trong khi MS không đổi, nên r tăng.' },
      { id: 'analyst', name: 'Chuyên viên ngân hàng', cost: 35, hint: 'Lần theo chuỗi r tăng → chi phí vay tăng → đầu tư tư nhân giảm.' }
    ]
  },
  {
    title: 'Bơm tiền cứu phố mua sắm', difficulty: 'Dễ', reward: 160, icon: '🚑', minPurchases: 2,
    brief: 'Kinh tế suy giảm, cửa hàng vắng khách. Ngân hàng trung ương cân nhắc mua trái phiếu để tăng cung tiền.',
    task: 'Đề xuất chính sách tiền tệ phù hợp và giải thích chuỗi tác động từ cung tiền đến lãi suất, đầu tư và tổng cầu.',
    answerKey: 'Chính sách tiền tệ mở rộng tăng MS, hạ r, khuyến khích vay và đầu tư, làm AD tăng để hỗ trợ sản lượng và việc làm.',
    shop: [
      { id: 'policy', name: 'Thẻ chính sách', cost: 15, hint: 'Mua trái phiếu trên thị trường mở làm cung tiền tăng.' },
      { id: 'rate', name: 'Bản tin lãi suất', cost: 20, hint: 'MS tăng làm lãi suất cân bằng giảm.' },
      { id: 'business', name: 'Khảo sát doanh nghiệp', cost: 30, hint: 'Lãi suất thấp khuyến khích đầu tư; AD dịch phải.' }
    ]
  },
  {
    title: 'Phanh gấp giữa cơn sốt giá', difficulty: 'Vừa', reward: 200, icon: '🧯', minPurchases: 2,
    brief: 'Lạm phát tăng mạnh trong khi tổng cầu đang vượt mức sản lượng tự nhiên. Nhà điều hành muốn hạ nhiệt nền kinh tế.',
    task: 'Chọn hướng chính sách tiền tệ, nêu thay đổi trên thị trường tiền và giải thích lợi ích cùng rủi ro của lựa chọn.',
    answerKey: 'Chính sách thắt chặt giảm MS, làm r tăng, giảm vay/đầu tư và AD. Nó kiềm chế áp lực giá nhưng có thể làm sản lượng và việc làm suy yếu.',
    shop: [
      { id: 'inflation', name: 'Bản tin lạm phát', cost: 20, hint: 'Bài toán ưu tiên giảm áp lực tổng cầu và lạm phát.' },
      { id: 'money', name: 'Hồ sơ cung tiền', cost: 25, hint: 'Chính sách thắt chặt làm MS dịch trái và r tăng.' },
      { id: 'tradeoff', name: 'Bản ghi đánh đổi', cost: 35, hint: 'Nêu cả lợi ích kiềm giá lẫn rủi ro giảm sản lượng/việc làm.' }
    ]
  },
  {
    title: 'Tuyến metro và vòng quay thu nhập', difficulty: 'Vừa', reward: 210, icon: '🚇', minPurchases: 2,
    brief: 'Chính phủ chi 100 nghìn tỷ đồng xây tuyến metro mới ở TP. Hồ Chí Minh. Nhà thầu thuê lao động, mua vật liệu và trả lương.',
    task: 'Giải thích vì sao tác động lên GDP có thể lớn hơn khoản chi ban đầu. Vẽ hoặc mô tả ít nhất hai vòng chi tiêu tiếp theo.',
    answerKey: 'Chi tiêu công tạo thu nhập cho nhà thầu/người lao động; họ tiếp tục tiêu dùng, tạo thu nhập cho cửa hàng và doanh nghiệp khác. Hiệu ứng số nhân làm tổng AD/GDP tăng hơn khoản ban đầu, tùy MPC và các rò rỉ.',
    shop: [
      { id: 'contract', name: 'Hợp đồng metro', cost: 20, hint: 'Khoản chi ban đầu trở thành doanh thu và thu nhập của nhà thầu.' },
      { id: 'household', name: 'Khảo sát hộ dân', cost: 25, hint: 'Người nhận thu nhập đem một phần đi tiêu dùng.' },
      { id: 'supply', name: 'Bản đồ nhà cung cấp', cost: 35, hint: 'Chi tiêu vòng sau trở thành thu nhập cho đơn vị tiếp theo.' }
    ]
  },
  {
    title: 'Tính nhanh gói kích cầu', difficulty: 'Khó', reward: 270, icon: '🧮', minPurchases: 2,
    brief: 'MPC của nền kinh tế là 0,6. Quốc hội tăng chi tiêu chính phủ thêm 15 tỷ đồng. Giả sử đầu tư và xuất khẩu ròng không đổi, chưa có lấn át.',
    task: 'Tính số nhân chi tiêu và mức thay đổi sản lượng dự đoán. Trình bày công thức để đội khác kiểm tra được.',
    answerKey: 'k=1/(1−MPC)=1/0,4=2,5. ΔY=k×ΔG=2,5×15=37,5 tỷ đồng.',
    shop: [
      { id: 'formula', name: 'Tờ công thức', cost: 20, hint: 'Trong mô hình giản đơn: k=1/(1−MPC).' },
      { id: 'numbers', name: 'Bộ số liệu MPC', cost: 25, hint: 'MPC=0,6 nên 1−MPC=0,4.' },
      { id: 'calculator', name: 'Máy tính chính sách', cost: 35, hint: 'Tính k trước, sau đó nhân k với ΔG.' }
    ]
  },
  {
    title: 'Tấm vé giảm thuế', difficulty: 'Khó', reward: 260, icon: '🎟️', minPurchases: 2,
    brief: 'Chính phủ cân nhắc giảm thuế cho hộ gia đình. Có người coi đây là thay đổi lâu dài, người khác nghĩ chỉ giảm thuế tạm thời.',
    task: 'Giải thích tác động đến thu nhập khả dụng và tiêu dùng. So sánh quy mô dịch chuyển AD nếu người dân tin giảm thuế là lâu dài hay tạm thời.',
    answerKey: 'Giảm thuế tăng thu nhập khả dụng; hộ gia đình chỉ tiêu dùng phần MPC và tiết kiệm phần còn lại. Giảm thuế lâu dài thường tạo mức tăng tiêu dùng lớn hơn và AD dịch phải nhiều hơn; giảm tạm thời có tác động nhỏ hơn do bất định.',
    shop: [
      { id: 'survey', name: 'Khảo sát MPC', cost: 20, hint: 'Người dân chia thu nhập tăng thêm thành tiêu dùng và tiết kiệm.' },
      { id: 'expectations', name: 'Bản tin kỳ vọng', cost: 25, hint: 'Mức tin rằng cắt thuế là vĩnh viễn ảnh hưởng quyết định tiêu dùng.' },
      { id: 'ad', name: 'Đồ thị tổng cầu', cost: 35, hint: 'Tiêu dùng tăng làm AD dịch phải; tác động lâu dài thường lớn hơn.' }
    ]
  },
  {
    title: 'Gói kích thích và cú chậm trễ', difficulty: 'Khó', reward: 300, icon: '⏱️', minPurchases: 2,
    brief: 'Chính phủ tăng chi tiêu để chống suy thoái. Thu nhập tăng kéo nhu cầu tiền lên trong khi cung tiền giữ nguyên, khiến doanh nghiệp lo lãi suất và chi phí vay tăng. Gói dự án mới lại cần nhiều tháng để triển khai.',
    task: 'Giải thích hiệu ứng lấn át đầu tư tư nhân và độ trễ của chính sách. Đề xuất một bộ ổn định tự động có thể hỗ trợ hộ gia đình trong lúc chờ dự án phát huy tác dụng.',
    answerKey: 'G tăng làm AD và thu nhập tăng; thu nhập cao làm cầu tiền tăng. MS cố định nên r tăng; vay vốn đắt hơn khiến đầu tư tư nhân giảm, bù trừ một phần mức tăng G. Tài khóa cần nhiều tháng hoặc lâu hơn để phát huy; trong lúc chờ, trợ cấp thất nghiệp tăng và thuế thu nhập giảm tự động giúp ổn định thu nhập khả dụng.',
    shop: [
      { id: 'income', name: 'Bảng truyền dẫn chính sách', cost: 20, hint: 'G tăng làm AD, thu nhập và cầu tiền tăng; với MS cố định, r tăng và đầu tư tư nhân giảm.' },
      { id: 'loan', name: 'Lịch độ trễ dự án', cost: 25, hint: 'Tài khóa cần nhiều tháng hoặc lâu hơn để triển khai; tiền tệ cũng có độ trễ tác động.' },
      { id: 'factory', name: 'Bộ ổn định tự động', cost: 35, hint: 'Trợ cấp thất nghiệp tăng và thuế thu nhập giảm tự động khi kinh tế suy yếu.' }
    ]
  },
];

const specialCards = [
  { title: 'Đổi case', detail: 'Đổi case và khoản vốn thưởng case với một đội khác. Tiền điều chỉnh theo chênh lệch phần thưởng.' },
  { title: 'Nhân đôi kho bạc', detail: 'Nhân đôi toàn bộ số tiền hiện có của đội bạn.' },
  { title: 'Cắt đôi đối thủ', detail: 'Chọn một đội khác; số tiền của đội đó giảm còn một nửa.' },
  { title: 'Cướp 50 tỷ', detail: 'Chọn một đội khác; chuyển tối đa 50 tỷ từ họ sang đội bạn.' },
  { title: 'Thưởng quân số', detail: 'Đội bạn nhận 10 tỷ cho mỗi thành viên đang ở trong phòng.' },
  { title: 'Đổi két', detail: 'Đổi toàn bộ số tiền hiện có của đội bạn với một đội khác.' },
  { title: 'Vốn nóng', detail: 'Đội bạn nhận thêm 100 tỷ.' }
];
const startingPurses = [650, 850, 1100, 1400, 1800, 2300, 2900, 3600];

const json = (res, status, data) => {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(data));
};
const bodyOf = req => new Promise((resolve, reject) => {
  let text = '';
  req.on('data', chunk => { text += chunk; if (text.length > 20000) reject(new Error('Yêu cầu quá lớn.')); });
  req.on('end', () => { try { resolve(JSON.parse(text || '{}')); } catch { reject(new Error('Dữ liệu gửi lên không hợp lệ.')); } });
});
const shortCode = () => crypto.randomBytes(3).toString('hex').toUpperCase();
const clean = (s, n = 24) => String(s || '').trim().replace(/[<>]/g, '').slice(0, n);
const isHost = (room, id) => room.hostId === id;
const teamForPlayer = (room, id) => room.players.get(id)?.teamId ? room.teams.find(t => t.id === room.players.get(id).teamId) : null;
const eligibleCaseTeams = room => room.teams.filter(t => !t.caseId);
const eligibleSpecialTeams = room => room.teams.filter(t => t.balance >= 100);

function view(room, viewerId) {
  const admin = isHost(room, viewerId);
  const player = room.players.get(viewerId);
  const myTeam = player?.teamId ? room.teams.find(t => t.id === player.teamId) : null;
  const myCase = myTeam?.caseId ? cases[myTeam.caseId - 1] : null;
  const caseAssigned = ['build', 'specialAuction', 'specialUse', 'final'].includes(room.phase);
  const specialRevealed = ['specialUse', 'final'].includes(room.phase);
  const caseCurrent = room.phase === 'caseAuction' ? {
    lot: room.caseLot + 1, total: 8, eligibleCount: eligibleCaseTeams(room).length,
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
    bidHistory: room.specialBidHistory.map(x => ({ teamName: room.teams.find(t => t.id === x.teamId)?.name, bid: x.bid })),
    eligible: myTeam ? myTeam.balance >= 100 : false,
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
  const specialHistory = room.specialCards.map(x => ({ lot: x.lot, teamId: x.teamId, teamName: x.teamId ? room.teams.find(t => t.id === x.teamId)?.name : null, bid: x.bid, title: specialRevealed && x.teamId ? specialCards[x.cardId].title : null }));
  const revealedSpecials = specialRevealed ? room.specialCards.filter(x => x.teamId).map(x => ({ lot: x.lot, cardId: x.cardId, teamId: x.teamId, teamName: room.teams.find(t => t.id === x.teamId)?.name, card: specialCards[x.cardId] })) : [];
  const currentEffect = currentCard?.teamId ? { lot: currentCard.lot, teamId: currentCard.teamId, teamName: room.teams.find(t => t.id === currentCard.teamId)?.name, cardId: currentCard.cardId, card: specialCards[currentCard.cardId], isMine: currentCard.teamId === myTeam?.id } : null;
  const final = room.phase === 'final' ? room.teams.map(t => ({ id: t.id, name: t.name, members: t.members.size, balance: t.balance, caseTitle: t.caseId ? cases[t.caseId - 1].title : null })).sort((a, b) => b.balance - a.balance) : null;
  return {
    code: room.code, phase: room.phase, hostId: room.hostId, isHost: admin,
    round: room.caseLot + 1, caseLot: caseCurrent, specialLot: specialCurrent,
    you: player ? { id: viewerId, name: player.name, teamId: player.teamId, teamName: myTeam?.name || null, isHost: false } : { id: viewerId, name: 'Quản trò', isHost: admin },
    teams: publicTeams, myTeam: teamPrivate, hostTeams: adminTeams,
    caseHistory, specialHistory, specialCards: revealedSpecials, currentEffect,
    answerReviews: admin && room.phase === 'build' ? room.teams.filter(t => t.answerSubmission).map(t => ({ teamId: t.id, teamName: t.name, caseTitle: cases[t.caseId - 1].title, answer: t.answerSubmission, answerKey: cases[t.caseId - 1].answerKey, purchases: [...t.purchases] })) : [],
    caseSolvedCount: room.teams.filter(t => t.solved).length,
    final, specialActions: room.specialActions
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
    const body = await bodyOf(req); const name = clean(body.hostName || 'Quản trò');
    let code; do { code = shortCode(); } while (rooms.has(code));
    const hostId = crypto.randomUUID();
    const teams = Array.from({ length: 8 }, (_, i) => ({
      id: crypto.randomUUID(), name: `Đội ${i + 1}`, members: new Map(),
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
    if (!room || room.phase !== 'lobby') return json(res, 404, { error: 'Phòng không tồn tại hoặc đã bắt đầu.' });
    const team = room.teams.find(t => t.id === body.teamId);
    const name = clean(body.name);
    if (!team) return json(res, 400, { error: 'Chọn một đội để tham gia.' });
    if (!name) return json(res, 400, { error: 'Nhập tên thành viên trước nhé.' });
    const id = crypto.randomUUID(); team.members.set(id, { name }); room.players.set(id, { name, teamId: team.id });
    return json(res, 201, { id, teamId: team.id, teamName: team.name });
  }

  const roomGet = url.pathname.match(/^\/api\/rooms\/([A-Z0-9]+)$/);
  if (req.method === 'GET' && roomGet) {
    const room = rooms.get(roomGet[1]); const id = url.searchParams.get('id');
    if (!room) return json(res, 404, { error: 'Phòng không tồn tại.' });
    if (!id) {
      if (room.phase === 'final') return json(res, 200, view(room, null));
      return json(res, 200, { code: room.code, phase: room.phase, teams: room.teams.map(t => ({ id: t.id, name: t.name, members: t.members.size })) });
    }
    if (!room.players.has(id)) return json(res, 404, { error: 'Phòng hoặc phiên đăng nhập không tồn tại.' });
    return json(res, 200, view(room, id));
  }

  const route = url.pathname.match(/^\/api\/rooms\/([A-Z0-9]+)\/(start|case-bid|resolve-case|buy|answer|review|special-bid|resolve-special|use-special)$/);
  if (req.method === 'POST' && route) {
    const [, code, action] = route; const room = rooms.get(code); const body = await bodyOf(req);
    if (!room || !room.players.has(body.id)) return json(res, 404, { error: 'Phòng hoặc phiên đăng nhập không tồn tại.' });
    const actor = room.players.get(body.id); const team = teamForPlayer(room, body.id); const host = isHost(room, body.id);
    const fail = (status, error) => json(res, status, { error });
    if (['start', 'resolve-case', 'review', 'resolve-special'].includes(action) && !host) return fail(403, 'Thao tác này chỉ dành cho quản trò.');
    if (action === 'start') {
      if (room.phase !== 'lobby') return fail(409, 'Phòng đã bắt đầu.');
      if (room.teams.some(t => t.members.size === 0)) return fail(409, 'Cần đủ thành viên đại diện cho cả 8 đội trước khi bắt đầu.');
      const shuffled = [...startingPurses].sort(() => Math.random() - 0.5);
      room.teams.forEach((t, i) => { t.balance = shuffled[i]; });
      room.phase = 'caseAuction'; room.caseLot = 0;
    }
    if (action === 'case-bid') {
      if (room.phase !== 'caseAuction' || !team || team.caseId) return fail(409, 'Đội bạn không còn tham gia đấu case ở vòng này.');
      if (room.caseBid?.teamId === team.id) return fail(409, 'Đội bạn đang dẫn giá. Chờ đội khác trả giá hoặc quản trò chốt lô.');
      const bid = Number(body.bid);
      const min = room.caseBid ? room.caseBid.bid + 10 : 10;
      if (!Number.isSafeInteger(bid) || bid < min || bid > team.balance - 90) return fail(400, `Giá phải từ ${min} đến ${Math.max(0, team.balance - 90)} tỷ; cần giữ lại 90 tỷ để giải case.`);
      room.caseBid = { teamId: team.id, bid }; room.caseBidHistory.push({ teamId: team.id, bid });
    }
    if (action === 'resolve-case') {
      if (room.phase !== 'caseAuction') return fail(409, 'Vòng đấu case không hoạt động.');
      if (!room.caseBid) return fail(409, 'Cần có ít nhất một lượt trả giá trước khi chốt case.');
      resolveCaseLot(room);
    }
    if (action === 'buy') {
      if (room.phase !== 'build' || !team || !team.caseId || team.solved || team.answerSubmission) return fail(409, 'Chưa thể mua tư liệu lúc này.');
      const item = cases[team.caseId - 1].shop.find(x => x.id === body.itemId);
      if (!item || team.purchases.has(item.id)) return fail(400, 'Tư liệu không hợp lệ hoặc đã mua.');
      if (team.balance < item.cost) return fail(400, 'Ví đội không đủ tiền mua tư liệu này.');
      team.balance -= item.cost; team.purchases.add(item.id);
    }
    if (action === 'answer') {
      if (room.phase !== 'build' || !team || !team.caseId || team.solved || team.answerSubmission) return fail(409, 'Chưa thể nộp lời giải lúc này.');
      const c = cases[team.caseId - 1]; const answer = clean(body.answer, 5000);
      if (team.purchases.size < c.minPurchases) return fail(409, `Mua ít nhất ${c.minPurchases} tư liệu cho case trước khi nộp lời giải.`);
      if (answer.length < 30) return fail(400, 'Lời giải cần ít nhất 30 ký tự để quản trò chấm.');
      team.answer = answer; team.answerSubmission = answer; team.feedback = '';
    }
    if (action === 'review') {
      if (room.phase !== 'build') return fail(409, 'Không ở giai đoạn chấm case.');
      const target = room.teams.find(t => t.id === body.teamId);
      if (!target?.answerSubmission || target.solved) return fail(409, 'Đội này chưa có lời giải cần chấm.');
      if (body.approved) { target.solved = true; target.balance += cases[target.caseId - 1].reward; target.answerSubmission = ''; target.feedback = 'Đã duyệt. Đội nhận vốn thưởng case.'; }
      else { target.answerSubmission = ''; target.answer = ''; target.feedback = clean(body.feedback || 'Hãy bổ sung lập luận rồi nộp lại.', 300); }
      if (room.teams.every(t => t.solved)) { room.phase = 'specialAuction'; room.specialLot = 0; room.specialBid = null; room.specialBidHistory = []; }
    }
    if (action === 'special-bid') {
      if (room.phase !== 'specialAuction' || !team || team.balance < 100) return fail(409, 'Chỉ đội còn ít nhất 100 tỷ mới được đấu giá món bí ẩn.');
      if (room.specialBid?.teamId === team.id) return fail(409, 'Đội bạn đang dẫn giá. Chờ đội khác trả giá hoặc quản trò chốt lô.');
      const bid = Number(body.bid);
      const min = room.specialBid ? room.specialBid.bid + 10 : 10;
      if (!Number.isSafeInteger(bid) || bid < min || bid > team.balance) return fail(400, `Giá phải từ ${min} đến ${team.balance} tỷ.`);
      room.specialBid = { teamId: team.id, bid }; room.specialBidHistory.push({ teamId: team.id, bid });
    }
    if (action === 'resolve-special') {
      if (room.phase !== 'specialAuction') return fail(409, 'Vòng món bí ẩn không hoạt động.');
      if (!room.specialBid && eligibleSpecialTeams(room).length) return fail(409, 'Cần có lượt trả giá trước khi chốt lô bí ẩn.');
      resolveSpecialLot(room);
    }
    if (action === 'use-special') {
      if (room.phase !== 'specialUse' || !team) return fail(409, 'Chưa thể dùng món bí ẩn.');
      const card = room.specialCards[room.specialUseIndex];
      if (!card || card.teamId !== team.id) return fail(403, 'Món đang xử lý thuộc về đội khác.');
      const target = room.teams.find(t => t.id === body.targetTeamId);
      const otherTarget = target && target.id !== team.id;
      switch (card.cardId) {
        case 0: {
          if (!otherTarget || !team.caseId || !target.caseId) return fail(400, 'Chọn một đội khác để đổi case.');
          const ownCase = team.caseId; const theirCase = target.caseId;
          const difference = cases[theirCase - 1].reward - cases[ownCase - 1].reward;
          if ((difference > 0 && target.balance < difference) || (difference < 0 && team.balance < -difference)) return fail(409, 'Đội kia chưa đủ tiền để đổi phần vốn thưởng chênh lệch.');
          team.balance += difference; target.balance -= difference;
          team.caseId = theirCase; target.caseId = ownCase;
          room.specialActions.push(`${team.name} đổi case với ${target.name}; vốn thưởng được chuyển theo case.`);
          break;
        }
        case 1: team.balance *= 2; room.specialActions.push(`${team.name} nhân đôi kho bạc.`); break;
        case 2:
          if (!otherTarget) return fail(400, 'Chọn một đội khác để cắt đôi tiền.');
          target.balance = Math.floor(target.balance / 2); room.specialActions.push(`${team.name} cắt đôi kho bạc của ${target.name}.`); break;
        case 3:
          if (!otherTarget) return fail(400, 'Chọn một đội khác để cướp tiền.');
          { const amount = Math.min(50, target.balance); target.balance -= amount; team.balance += amount; room.specialActions.push(`${team.name} cướp ${amount} tỷ từ ${target.name}.`); }
          break;
        case 4: { const bonus = team.members.size * 10; team.balance += bonus; room.specialActions.push(`${team.name} nhận thưởng quân số: ${bonus} tỷ.`); break; }
        case 5:
          if (!otherTarget) return fail(400, 'Chọn một đội khác để đổi két.');
          [team.balance, target.balance] = [target.balance, team.balance]; room.specialActions.push(`${team.name} đổi két với ${target.name}.`); break;
        case 6: team.balance += 100; room.specialActions.push(`${team.name} nhận thêm 100 tỷ.`); break;
      }
      team.usedSpecial = true; room.specialUseIndex += 1; skipUnownedSpecials(room);
    }
    return json(res, 200, view(room, body.id));
  }
  if (req.method === 'GET' && url.pathname === '/') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
    return fs.createReadStream(path.join(__dirname, 'index.html')).pipe(res);
  }
  return json(res, 404, { error: 'Không tìm thấy trang này.' });
}

http.createServer((req, res) => handle(req, res).catch(error => json(res, 500, { error: error.message || 'Lỗi máy chủ.' })))
  .listen(PORT, '0.0.0.0', () => console.log(`Macro Auction đang chạy tại http://localhost:${PORT}`));
