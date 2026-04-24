const data = require('../data/viet-han.json');

function getIds(keywords) {
  return data.filter(x => {
    const v = x.vietnamese.toLowerCase();
    const words = v.split(/[,，;\s]+/).map(w => w.trim());
    return keywords.some(k => words.includes(k));
  }).map(x => x.id);
}

const categories = {
  animal: getIds(['mèo', 'chó', 'chim', 'cá', 'ngựa', 'bò', 'trâu', 'cừu', 'dê', 'lợn', 'heo', 'gà', 'vịt', 'rắn', 'rồng', 'hổ', 'thỏ', 'khỉ', 'voi', 'gấu']),
  color: getIds(['đỏ', 'vàng', 'trắng', 'đen', 'xám', 'hồng', 'tím', 'cam', 'nâu']),
  food: getIds(['cơm', 'gạo', 'mì', 'thịt', 'trứng', 'canh', 'muối', 'dầu', 'rượu', 'trà', 'sữa', 'đậu', 'dưa', 'táo', 'nho', 'đào', 'lê', 'chuối']),
  emotion: getIds(['yêu', 'thích', 'vui', 'buồn', 'sợ', 'khóc', 'cười', 'mệt', 'lười', 'bận', 'rảnh', 'đói', 'khát']),
  time: getIds(['ngày', 'tháng', 'năm', 'giờ', 'phút', 'giây', 'sáng', 'tối', 'trưa', 'chiều', 'tuần']),
  nature: getIds(['trời', 'đất', 'núi', 'sông', 'nước', 'cây', 'hoa', 'mây', 'gió', 'mưa', 'nắng', 'biển', 'rừng', 'cỏ', 'tre']),
  place: getIds(['nhà', 'phòng', 'cửa', 'bàn', 'ghế', 'giường', 'đèn', 'thành phố', 'làng', 'viện']),
  family: getIds(['cha', 'mẹ', 'bố', 'vợ', 'chồng', 'em', 'anh', 'chị']),
  people: getIds(['người', 'tôi', 'bạn', 'dân']),
  body: getIds(['tay', 'chân', 'đầu', 'mắt', 'tai', 'mũi', 'miệng', 'tim', 'răng', 'tóc']),
};

Object.keys(categories).forEach(cat => {
  console.log(`${cat}: ['${categories[cat].join("', '")}'],`);
});
