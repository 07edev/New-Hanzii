import { Character, QuizCategory } from '@/types/character';
import vietHanData from '@/data/viet-han.json';
import { api } from './apiClient';

const dictionary: Character[] = vietHanData as Character[];

function mapWordToCharacter(w: any): Character {
  return {
    id: w.id,
    character: w.hanzi,
    pinyin: w.pinyin,
    // CC-CEDICT lưu nghĩa Anh trong vietnamese field — dùng trực tiếp
    vietnamese: w.vietnamese || w.english || '',
    category: w.partOfSpeech,
  };
}

async function searchBackend(query: string): Promise<Character[]> {
  // Bỏ qua backend nếu chưa có server thật — tránh chờ timeout
  if (__DEV__) return [];
  try {
    const res = await api.get<{ words: any[]; total: number }>(
      `/api/dictionary/search?q=${encodeURIComponent(query)}&limit=30`
    );
    if (res.success && res.data?.words) {
      return res.data.words.map(mapWordToCharacter);
    }
  } catch {}
  return [];
}

// Danh sách chủ đề quiz (đã mở rộng với 500 từ)
const quizCategories: QuizCategory[] = [
  { id: 'all', name: 'Tất cả', icon: '📚', color: ['#11998e', '#38ef7d'] },
  { id: 'animal', name: 'Động vật', icon: '🐾', color: ['#ffecd2', '#fcb69f'] },
  { id: 'color', name: 'Màu sắc', icon: '🎨', color: ['#a18cd1', '#fbc2eb'] },
  { id: 'food', name: 'Ăn uống', icon: '🍜', color: ['#ff9a56', '#ff6a88'] },
  { id: 'emotion', name: 'Cảm xúc', icon: '😊', color: ['#a8edea', '#fed6e3'] },
  { id: 'time', name: 'Thời gian', icon: '⏰', color: ['#4facfe', '#00f2fe'] },
  { id: 'nature', name: 'Thiên nhiên', icon: '🌳', color: ['#30cfd0', '#330867'] },
  { id: 'place', name: 'Địa điểm', icon: '🏠', color: ['#84fab0', '#8fd3f4'] },
  { id: 'family', name: 'Gia đình', icon: '👨‍👩‍👧‍👦', color: ['#f093fb', '#f5576c'] },
  { id: 'job', name: 'Nghề nghiệp', icon: '👨‍💼', color: ['#4776e6', '#8e54e9'] },
  { id: 'clothing', name: 'Quần áo', icon: '👕', color: ['#ee9ca7', '#ffdde1'] },
  { id: 'hobby', name: 'Sở thích', icon: '⚽', color: ['#56ab2f', '#a8e063'] },
  { id: 'technology', name: 'Công nghệ', icon: '📱', color: ['#667eea', '#764ba2'] },
  { id: 'transport', name: 'Giao thông', icon: '🚗', color: ['#f2994a', '#f2c94c'] },
  { id: 'body', name: 'Cơ thể', icon: '🫀', color: ['#eb3349', '#f45c43'] },
  { id: 'study', name: 'Học tập', icon: '📖', color: ['#2193b0', '#6dd5ed'] },
  { id: 'number', name: 'Số đếm', icon: '🔢', color: ['#834d9b', '#d04ed6'] },
  { id: 'health', name: 'Sức khỏe', icon: '🏥', color: ['#11998e', '#38ef7d'] },
  { id: 'shopping', name: 'Mua sắm', icon: '🛒', color: ['#ff416c', '#ff4b2b'] },
  { id: 'daily', name: 'Sinh hoạt', icon: '🏡', color: ['#ee0979', '#ff6a00'] },
  { id: 'hsk1', name: 'HSK 1', icon: '🇨🇳', color: ['#11998e', '#38ef7d'] },
  { id: 'hsk2', name: 'HSK 2', icon: '🇨🇳', color: ['#667eea', '#764ba2'] },
  { id: 'hsk3', name: 'HSK 3', icon: '🇨🇳', color: ['#f093fb', '#f5576c'] },
  { id: 'hsk4', name: 'HSK 4', icon: '🇨🇳', color: ['#4776e6', '#8e54e9'] },
];

export const chineseAPI = {
  /**
   * Tìm kiếm chữ Hán theo tiếng Việt
   */
  async searchCharacter(query: string): Promise<Character[]> {
    try {
      if (!query.trim()) return [];

      // Thử backend trước — 124k từ
      const backendResults = await searchBackend(query);
      if (backendResults.length > 0) return backendResults;

      // Fallback về local 700 từ nếu backend không có kết quả hoặc offline

      const searchTerm = query.trim().toLowerCase();
      const results: { entry: Character; score: number }[] = [];

      for (const entry of dictionary) {
        let score = 0;
        let matched = false;

        // Tìm theo chữ Hán
        if (entry.character === query) {
          score = 1000;
          matched = true;
        } else if (entry.character.includes(query)) {
          score = 900;
          matched = true;
        }
        
        // Tìm theo tiếng Việt
        if (!matched) {
          const vietnamese = entry.vietnamese.toLowerCase();
          const viWords = vietnamese.split(/[,;]/).map(w => w.trim());
          
          // Exact match
          if (viWords.includes(searchTerm)) {
            score = 950;
            matched = true;
          }
          // Starts with
          else if (viWords.some(w => w.startsWith(searchTerm))) {
            score = 900;
            matched = true;
          }
          // Contains
          else if (vietnamese.includes(searchTerm)) {
            score = 850;
            matched = true;
          }
        }
        
        // Tìm theo Pinyin
        if (!matched) {
          const pinyin = entry.pinyin.toLowerCase().replace(/\s+/g, '');
          const pinyinSpaced = entry.pinyin.toLowerCase();
          
          if (pinyin === searchTerm || pinyinSpaced === searchTerm) {
            score = 800;
            matched = true;
          } else if (pinyin.includes(searchTerm) || pinyinSpaced.includes(searchTerm)) {
            score = 750;
            matched = true;
          }
        }

        if (matched) {
          results.push({ entry, score });
        }
      }

      // Sắp xếp theo score
      results.sort((a, b) => b.score - a.score);

      return results.map(r => r.entry);
    } catch (error) {
      console.error('Error searching:', error);
      return [];
    }
  },

  /**
   * Lấy thông tin chi tiết của 1 chữ Hán
   */
  async getCharacterDetail(character: string): Promise<Character | null> {
    try {
      const results = await this.searchCharacter(character);
      return results.length > 0 ? results[0] : null;
    } catch (error) {
      console.error('Error fetching character detail:', error);
      return null;
    }
  },

  /**
   * Lấy tất cả chữ Hán (cho trang Home)
   */
  getAllCharacters(): Character[] {
    return dictionary;
  },

  /**
   * Lấy tổng số từ
   */
  getTotalEntries(): number {
    return dictionary.length;
  },

  /**
   * Lấy danh sách chủ đề quiz
   */
  getQuizCategories(): QuizCategory[] {
    return quizCategories;
  },

  /**
   * Lấy chữ Hán theo category
   */
  getCharactersByCategory(categoryId: string): Character[] {
    if (categoryId === 'all') {
      return dictionary;
    }

    // Mapping ID từ điển -> category (đã cập nhật với 700 từ)
    const categoryMapping: { [key: string]: string[] } = {
      // Động vật (40 từ): cua, cá voi, cá mập, lợn, chuột, ếch, muỗi, ruồi, ốc sên, công...
      animal: ['205', '206', '207', '208', '210', '211', '212', '213', '214', '215', '216', '217', '218', '219', '220', '221', '222', '301', '302', '303', '304', '305', '306', '307', '308', '309', '310', '436', '437', '438', '501', '502', '503', '504', '505', '506', '507', '508', '509', '510'],
      
      // Màu sắc (18 từ)
      color: ['95', '96', '97', '98', '172', '186', '187', '190', '191', '192', '193', '194', '195', '196', '311', '312', '313', '314'],
      
      // Ăn uống (61 từ): nướng, xào, luộc, hấp, chiên, đậu phụ, rượu, kem, bánh...
      food: ['17', '236', '237', '238', '240', '241', '242', '244', '245', '246', '247', '248', '249', '250', '252', '253', '254', '255', '256', '257', '315', '316', '317', '318', '319', '320', '321', '322', '323', '324', '325', '326', '327', '328', '329', '330', '433', '434', '435', '439', '440', '441', '442', '443', '444', '445', '446', '447', '448', '449', '450', '511', '512', '513', '514', '515', '516', '517', '518', '519', '520'],
      
      // Cảm xúc (34 từ): nhớ, ghét, ghen tị, kiêu ngạo, nghi ngờ, kỳ vọng, xúc động, cảm ơn, xin lỗi...
      emotion: ['4', '89', '90', '148', '149', '150', '151', '179', '272', '273', '274', '276', '277', '278', '279', '281', '331', '332', '333', '334', '335', '336', '337', '338', '521', '522', '523', '524', '525', '526', '527', '528', '529', '530'],
      
      // Thời gian + Thời tiết (34 từ): nắng, âm u, sương mù, cầu vồng, nóng, lạnh, mát, ấm...
      time: ['9', '36', '51', '53', '54', '55', '105', '283', '284', '285', '286', '287', '288', '289', '339', '340', '341', '342', '343', '344', '345', '346', '347', '348', '531', '532', '533', '534', '535', '536', '537', '538', '539', '540'],
      
      // Thiên nhiên (24 từ)
      nature: ['9', '11', '16', '55', '162', '169', '170', '232', '233', '234', '235', '251', '349', '350', '351', '352', '353', '354', '355', '356', '357', '358', '359', '360'],
      
      // Địa điểm (26 từ)
      place: ['45', '108', '155', '156', '159', '258', '259', '260', '261', '262', '263', '264', '266', '361', '362', '363', '364', '365', '366', '367', '368', '369', '370', '371', '372', '432'],
      
      // Gia đình (23 từ): ông bà, cháu, chú, thím, cậu, cô, dì, mẹ chồng, con dâu...
      family: ['373', '374', '375', '376', '377', '378', '379', '380', '381', '382', '383', '384', '385', '541', '542', '543', '544', '545', '546', '547', '548', '549', '550'],
      
      // Nghề nghiệp (20 từ): luật sư, phóng viên, hướng dẫn viên, kỹ sư, nhà thiết kế, nhân viên, ông chủ, thư ký, phiên dịch, nhà khoa học...
      job: ['386', '387', '388', '389', '390', '391', '392', '393', '394', '395', '551', '552', '553', '554', '555', '556', '557', '558', '559', '560'],
      
      // Quần áo (20 từ): bộ, cái, cổ áo, tay áo, nút áo, bông, lụa, da, len...
      clothing: ['396', '397', '398', '399', '400', '401', '402', '403', '404', '405', '561', '562', '563', '564', '565', '566', '567', '568', '569', '570'],
      
      // Thể thao & Sở thích (20 từ): bóng đá, bóng rổ, bóng chuyền, bóng bàn, cầu lông, bơi, trượt tuyết, leo núi, câu cá, cờ...
      hobby: ['406', '407', '408', '409', '410', '411', '412', '413', '414', '415', '571', '572', '573', '574', '575', '576', '577', '578', '579', '580'],
      
      // Công nghệ (20 từ): màn hình, bàn phím, chuột máy tính, phần mềm, phần cứng, sạc, wifi, tin nhắn, email, tìm kiếm...
      technology: ['416', '417', '418', '419', '420', '421', '422', '423', '424', '425', '581', '582', '583', '584', '585', '586', '587', '588', '589', '590'],
      
      // Giao thông (16 từ): xe máy, xe đạp, taxi, tàu cao tốc, vé, chỗ ngồi, chờ xe, đổi xe, đậu xe, đèn giao thông...
      transport: ['426', '427', '428', '429', '430', '431', '591', '592', '593', '594', '595', '596', '597', '598', '599', '600'],
      
      // Cơ thể (32 từ): vai, ngực, eo, đầu gối, khuỷu tay, mắt cá chân, cổ, lông mày, lông mi, môi, dạ dày, gan, phổi, thận, não, xương, máu...
      body: ['451', '452', '453', '454', '455', '456', '457', '458', '459', '460', '461', '462', '463', '464', '465', '601', '602', '603', '604', '605', '606', '607', '608', '609', '610', '611', '612', '613', '614', '615', '616', '617'],
      
      // Học tập (28 từ): đọc, viết, nghe, nói, luyện tập, ôn tập, bài tập, điểm, đỗ, tốt nghiệp, lớp...
      study: ['466', '467', '468', '469', '470', '471', '472', '473', '474', '475', '476', '477', '478', '479', '480', '618', '619', '620', '621', '622', '623', '624', '625', '626', '627', '628', '629', '630'],
      
      // Số đếm + Phương hướng (36 từ): hai, mấy, nhiều, ít, mỗi, đông tây nam bắc, trái phải, trên dưới, trong ngoài...
      number: ['481', '482', '483', '484', '485', '486', '487', '488', '489', '490', '491', '492', '493', '494', '495', '496', '497', '498', '499', '500', '631', '632', '633', '634', '635', '636', '637', '638', '639', '640', '641', '642', '643', '644', '645', '646', '647', '648', '649', '650', '651', '652', '653', '654', '655', '656', '657', '658'],
      
      // Sức khỏe (10 từ): bệnh, đau, sốt, ho, cảm, thuốc, tiêm, kiểm tra, nghỉ, khỏe
      health: ['659', '660', '661', '662', '663', '664', '665', '666', '667', '668'],
      
      // Mua sắm (20 từ): mua, bán, tiền, đắt, rẻ, trả tiền, tiền mặt, quẹt thẻ, thối tiền, giảm giá, tặng quà, đặt bàn, đặt trước, rút tiền, gửi tiền, mượn, trả, đổi, sửa
      shopping: ['669', '670', '671', '672', '673', '674', '675', '676', '677', '678', '679', '680', '681', '682', '683', '684', '685', '686', '687', '688'],
      
      // Sinh hoạt (12 từ): mở, đóng, mặc, cởi, giặt, đánh răng, ngủ, thức dậy, dậy, nằm, ngồi, đứng
      daily: ['689', '690', '691', '692', '693', '694', '695', '696', '697', '698', '699', '700'],

      hsk1: ['701','702','703','704','705','706','707','708','709','710','711','712','713','714','715','716','717','718','719','720','721','722','723','724','725','726','727','728','729','730','731','732','733','734','735','736','737','738','739','740','741','742','743','744','745','746','747','748','749','750','751','752','753','754','755','756','757','758','759','760','761','762','763','764','765','766','767'],
      hsk2: ['768','769','770','771','772','773','774','775','776','777','778','779','780','781','782','783','784','785','786','787','788','789','790','791','792','793','794','795','796','797','798','799','800','801','802','803','804','805','806','807','808','809','810','811','812','813','814','815','816','817','818','819','820','821','822','823','824','825','826','827','828','829','830','831','832','833','834','835','836','837','838','839','840','841','842','843','844','845','846','847','848','849','850'],
      hsk3: ['851','852','853','854','855','856','857','858','859','860','861','862','863','864','865','866','867','868','869','870','871','872','873','874','875','876','877','878','879','880','881','882','883','884','885','886','887','888','889','890','891','892','893','894','895','896','897','898','899','900','901','902','903','904','905','906','907','908','909','910','911','912','913','914','915','916','917','918','919','920','921','922','923','924','925','926','927','928','929','930','931','932','933','934','935','936','937','938','939','940','941','942','943','944','945','946','947','948','949','950','951','952','953','954','955','956','957','958','959','960','961','962','963','964','965','966','967','968','969','970','971','972','973','974','975','976','977','978','979','980','981','982','983','984','985','986','987','988','989','990','991','992','993','994','995','996','997','998','999','1000','1001','1002'],
      hsk4: ['1003','1004','1005','1006','1007','1008','1009','1010','1011','1012','1013','1014','1015','1016','1017','1018','1019','1020','1021','1022','1023','1024','1025','1026','1027','1028','1029','1030','1031','1032','1033','1034','1035','1036','1037','1038','1039','1040','1041','1042','1043','1044','1045','1046','1047','1048','1049','1050','1051','1052','1053','1054','1055','1056','1057','1058','1059','1060','1061','1062','1063','1064','1065','1066','1067','1068','1069','1070','1071','1072','1073','1074','1075','1076','1077','1078','1079','1080','1081','1082','1083','1084','1085','1086','1087','1088','1089','1090','1091','1092','1093','1094','1095','1096','1097','1098','1099','1100','1101','1102','1103','1104','1105','1106','1107','1108','1109','1110','1111','1112','1113','1114','1115','1116','1117','1118','1119','1120','1121','1122','1123','1124','1125','1126','1127','1128','1129','1130','1131','1132','1133','1134','1135','1136','1137','1138','1139','1140','1141','1142','1143','1144','1145','1146','1147','1148','1149','1150','1151','1152','1153','1154','1155','1156','1157','1158','1159','1160','1161','1162','1163','1164','1165','1166','1167','1168','1169','1170','1171','1172','1173','1174','1175','1176','1177','1178','1179','1180','1181','1182','1183','1184','1185','1186','1187','1188','1189','1190','1191','1192','1193','1194','1195','1196','1197','1198','1199','1200','1201','1202','1203','1204','1205','1206','1207','1208','1209','1210','1211','1212','1213','1214','1215','1216','1217','1218','1219','1220','1221','1222','1223','1224','1225','1226','1227','1228','1229','1230','1231','1232','1233','1234','1235','1236','1237','1238'],
    };

    const ids = categoryMapping[categoryId] || [];
    
    if (ids.length > 0) {
      return dictionary.filter(char => ids.includes(char.id));
    }

    return [];
  }
};
