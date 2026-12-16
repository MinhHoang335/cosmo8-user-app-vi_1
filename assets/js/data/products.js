/* Canonical prototype product catalog.
   Inventory is shared across every COSMO8 store, so products expose one global
   stock state instead of per-store quantities. */
(function () {
  var products = [
    {
      id: 'beauty-of-joseon-glow-deep-serum-rice-arbutin', brand: 'Beauty of Joseon',
      name: 'Glow Deep Serum Rice + Arbutin', price: '385,000 VND', category: 'serum', tint: 'rose', shape: 'dropper',
      description: 'A lightweight brightening serum that layers rice water, alpha-arbutin and niacinamide to support a clearer, more even-looking tone.',
      /* PR15 — độ phủ in theo TỪNG PHIÊN BẢN, nên phiên bản là dữ liệu, không phải chữ trong tên.
         Sản phẩm không khai `variants` được coi là một phiên bản duy nhất (PR15 ca một dòng). */
      variants: [
        { id: 'v-30ml', name: '30ml' },
        { id: 'v-50ml', name: '50ml' },
        { id: 'v-100ml', name: '100ml' },
        { id: 'v-15ml', name: '15ml' }
      ],
      badges: ['Brightening', 'Normal · combination skin'],
      ingredients: [['Rice Bran Water', 'Brightening and antioxidant support', '30%', true], ['Alpha-Arbutin', 'Targets the look of dark spots', '2%', true], ['Niacinamide', 'Supports tone and skin barrier', true], ['Glycerin', 'Humectant'], ['Panthenol', 'Soothing moisture'], ['Sodium Hyaluronate', 'Hydration']],
      howTo: ['After toner, dispense 2–3 drops into your palm.', 'Pat over the face and allow the serum to absorb.', 'Follow with moisturizer and daytime sunscreen.'],
      related: ['torriden-dive-in-low-molecular-serum', 'skin1004-madagascar-centella-ampoule', 'anua-heartleaf-77-soothing-toner']
    },
    {
      id: 'torriden-dive-in-low-molecular-serum', brand: 'Torriden', name: 'Dive-In Low Molecular Serum',
      aliases: ['Torriden Dive-In Hydrating Serum 50ml'], price: '320,000 VND', category: 'serum', tint: 'ice', shape: 'bottle',
      description: 'A fast-absorbing hydration serum with multi-weight hyaluronic acid and panthenol for skin that feels plumper without a sticky finish.',
      variants: [
        { id: 'v-30ml', name: '30ml' },
        { id: 'v-50ml', name: '50ml' }
      ],
      badges: ['Deep hydration', 'Dry · dehydrated skin'],
      ingredients: [['Hyaluronic Acid Complex', 'Multi-level hydration', true], ['Panthenol', 'Comforts dry skin', true], ['Allantoin', 'Soothing care', true], ['Betaine', 'Moisture support'], ['Madecassoside', 'Calming support'], ['Glycerin', 'Humectant']],
      howTo: ['Apply 2–3 drops after toner.', 'Press gently into face and neck.', 'Seal with moisturizer morning and night.'],
      related: ['beauty-of-joseon-glow-deep-serum-rice-arbutin', 'laneige-water-sleeping-mask-ex', 'dr-g-red-blemish-clear-soothing-cream']
    },
    {
      id: 'anua-heartleaf-77-soothing-toner', brand: 'Anua', name: 'Heartleaf 77% Soothing Toner',
      price: '295,000 VND', category: 'toner', tint: 'lav', shape: 'bottle',
      description: 'A watery daily toner centered on heartleaf extract to refresh, calm and prepare skin for the next steps of a routine.',
      badges: ['Soothing', 'Oily · sensitive skin'],
      ingredients: [['Heartleaf Extract', 'Calming botanical', '77%', true], ['Betaine', 'Hydration', true], ['Panthenol', 'Barrier support', true], ['Sugarcane Extract', 'Gentle conditioning'], ['Purslane Extract', 'Antioxidant support'], ['Chamomile Extract', 'Comforting care']],
      howTo: ['Saturate a cotton pad or clean palms after cleansing.', 'Sweep or pat across face and neck.', 'Repeat a light layer on areas that feel dry.'],
      related: ['skin1004-madagascar-centella-ampoule', 'cosrx-advanced-snail-96-mucin-essence', 'dr-g-red-blemish-clear-soothing-cream']
    },
    {
      id: 'round-lab-birch-juice-sunscreen-spf50', brand: 'Round Lab', name: 'Birch Juice Sunscreen SPF50+',
      price: '270,000 VND', category: 'sunscreen', tint: 'champ', shape: 'tube',
      description: 'A moisturizing broad-spectrum sunscreen with a lotion-like finish designed for comfortable everyday wear under makeup.',
      badges: ['SPF50+', 'Normal · dry skin'],
      ingredients: [['UV Filter Complex', 'Broad-spectrum protection', true], ['Birch Sap', 'Hydrating care', true], ['Niacinamide', 'Tone and barrier support', true], ['Hyaluronic Acid', 'Moisture'], ['Panthenol', 'Comforting care'], ['Allantoin', 'Soothing care']],
      howTo: ['Apply generously as the last morning skincare step.', 'Cover face, neck and exposed areas evenly.', 'Reapply every two hours or after sweating.'],
      related: ['beauty-of-joseon-glow-deep-serum-rice-arbutin', 'torriden-dive-in-low-molecular-serum', 'vaseline-gluta-hya-serum-burst-lotion']
    },
    {
      id: 'dr-g-red-blemish-clear-soothing-cream', brand: 'Dr.G', name: 'Red Blemish Clear Soothing Cream',
      price: '420,000 VND', category: 'cream', tint: 'rose', shape: 'jar',
      description: 'A light gel cream that adds cooling moisture and calming care for skin that is easily flushed or feels stressed.',
      badges: ['Calming moisture', 'Sensitive · blemish-prone skin'],
      ingredients: [['Centella Complex', 'Calming care', true], ['Madecassoside', 'Barrier support', true], ['Niacinamide', 'Tone support', true], ['Panthenol', 'Comforting moisture'], ['Beta-Glucan', 'Hydration'], ['Allantoin', 'Soothing care']],
      howTo: ['Use after serum.', 'Smooth a small amount over face and neck.', 'Add a second thin layer to dry areas if needed.'],
      related: ['anua-heartleaf-77-soothing-toner', 'skin1004-madagascar-centella-ampoule', 'torriden-dive-in-low-molecular-serum']
    },
    {
      id: 'skin1004-madagascar-centella-ampoule', brand: 'SKIN1004', name: 'Madagascar Centella Ampoule',
      price: '360,000 VND', category: 'serum', tint: 'lav', shape: 'dropper',
      description: 'A minimal watery ampoule focused on centella asiatica extract for lightweight hydration and a calmer-looking complexion.',
      badges: ['Minimal formula', 'Sensitive skin'],
      ingredients: [['Centella Asiatica Extract', 'Calming and antioxidant care', true], ['Glycerin', 'Humectant', true], ['Butylene Glycol', 'Moisture support', true], ['Cellulose Gum', 'Texture support']],
      howTo: ['Apply 2–3 drops to clean, toned skin.', 'Press into the face until absorbed.', 'Layer under moisturizer morning or night.'],
      related: ['anua-heartleaf-77-soothing-toner', 'dr-g-red-blemish-clear-soothing-cream', 'torriden-dive-in-low-molecular-serum']
    },
    {
      id: 'cosrx-advanced-snail-96-mucin-essence', brand: 'COSRX', name: 'Advanced Snail 96 Mucin Essence',
      price: '335,000 VND', category: 'essence', tint: 'ice', shape: 'bottle',
      description: 'A cushiony essence with snail secretion filtrate that helps skin feel hydrated, smooth and resilient.',
      badges: ['Barrier support', 'Dry · combination skin'],
      ingredients: [['Snail Secretion Filtrate', 'Hydration and recovery care', '96%', true], ['Betaine', 'Moisture support', true], ['Panthenol', 'Barrier care', true], ['Sodium Hyaluronate', 'Hydration'], ['Allantoin', 'Soothing care'], ['Arginine', 'Skin conditioning']],
      howTo: ['Apply after toner.', 'Spread a small amount across face and neck.', 'Pat gently, then follow with moisturizer.'],
      related: ['torriden-dive-in-low-molecular-serum', 'laneige-water-sleeping-mask-ex', 'anua-heartleaf-77-soothing-toner']
    },
    {
      id: 'laneige-water-sleeping-mask-ex', brand: 'Laneige', name: 'Water Sleeping Mask EX',
      price: '690,000 VND', category: 'mask', tint: 'champ', shape: 'jar',
      description: 'An overnight gel mask that delivers a final layer of moisture so skin feels refreshed and soft by morning.',
      badges: ['Overnight hydration', 'Normal · dry skin'],
      ingredients: [['Squalane', 'Softening care', true], ['Beta-Glucan', 'Hydration', true], ['Probiotic Ferment', 'Barrier support', true], ['Glycerin', 'Humectant'], ['Trehalose', 'Moisture retention'], ['Panthenol', 'Comforting care']],
      howTo: ['Use as the last step of your evening routine.', 'Spread a thin, even layer over face.', 'Leave overnight and rinse in the morning.'],
      related: ['torriden-dive-in-low-molecular-serum', 'laneige-lip-sleeping-mask-berry', 'dr-g-red-blemish-clear-soothing-cream']
    },
    {
      id: 'senka-perfect-whip-cleansing-foam', brand: 'Senka', name: 'Perfect Whip Cleansing Foam',
      price: '115,000 VND', category: 'cleanser', tint: 'ice', shape: 'tube',
      description: 'A rich foaming cleanser for removing daily buildup while leaving skin feeling clean and refreshed.',
      badges: ['Rich foam', 'Normal · oily skin'],
      ingredients: [['Silk Essence', 'Skin conditioning', true], ['Hyaluronic Acid', 'Hydration support', true], ['Glycerin', 'Humectant', true], ['Stearic Acid', 'Cleansing base'], ['Myristic Acid', 'Foam support'], ['Citric Acid', 'pH adjustment']],
      howTo: ['Lather a pea-sized amount with water.', 'Massage foam gently over damp skin.', 'Rinse thoroughly and follow with toner.'],
      related: ['anua-heartleaf-77-soothing-toner', 'paula-s-choice-2-bha-liquid-exfoliant', 'cosmo8-soft-cotton-pads-120-pcs']
    },
    {
      id: 'im-from-mugwort-essence-160ml', brand: "I'm From", name: 'Mugwort Essence 160ml',
      price: '590,000 VND', category: 'essence', tint: 'lav', shape: 'bottle',
      description: 'A single-focus watery essence made for soothing layers of moisture and simple routines.',
      badges: ['Single-focus care', 'Sensitive skin'],
      ingredients: [['Mugwort Extract', 'Soothing botanical care', '100%', true]],
      howTo: ['Apply after cleansing or toner.', 'Pat one or two layers over face.', 'Follow with serum and moisturizer.'],
      related: ['skin1004-madagascar-centella-ampoule', 'anua-heartleaf-77-soothing-toner', 'dr-g-red-blemish-clear-soothing-cream']
    },
    {
      id: 'paula-s-choice-2-bha-liquid-exfoliant', brand: "Paula's Choice", name: '2% BHA Liquid Exfoliant',
      price: '780,000 VND', category: 'exfoliant', tint: 'rose', shape: 'bottle',
      description: 'A leave-on salicylic acid exfoliant for clearing surface buildup and refining the look of pores and uneven texture.',
      badges: ['2% BHA', 'Oily · blemish-prone skin'],
      ingredients: [['Salicylic Acid', 'Leave-on exfoliation', '2%', true], ['Green Tea Extract', 'Antioxidant care', true], ['Methylpropanediol', 'Solvent and hydration', true], ['Butylene Glycol', 'Humectant']],
      howTo: ['Start two or three evenings per week after cleansing.', 'Apply a thin layer with hands or a cotton pad.', 'Do not rinse; follow with moisturizer and use daytime sunscreen.'],
      related: ['senka-perfect-whip-cleansing-foam', 'anua-heartleaf-77-soothing-toner', 'beauty-of-joseon-glow-deep-serum-rice-arbutin']
    },
    {
      id: 'beauty-of-joseon-revive-eye-serum-ginseng-retinal', brand: 'Beauty of Joseon', name: 'Revive Eye Serum Ginseng + Retinal',
      price: '340,000 VND', category: 'eye', tint: 'champ', shape: 'tube',
      description: 'A lightweight eye serum combining ginseng and retinal liposome for smoother-looking, well-moisturized skin around the eyes.',
      badges: ['Eye care', 'Normal · mature skin'],
      ingredients: [['Ginseng Root Water', 'Antioxidant care', true], ['Retinal Liposome', 'Smoothing care', true], ['Niacinamide', 'Tone support', true], ['Glycerin', 'Hydration'], ['Ceramide NP', 'Barrier support'], ['Tocopherol', 'Antioxidant care']],
      howTo: ['Use a rice-grain amount for both eyes in the evening.', 'Tap gently around the orbital area.', 'Start every other night, then increase as tolerated.'],
      related: ['beauty-of-joseon-glow-deep-serum-rice-arbutin', 'round-lab-birch-juice-sunscreen-spf50', 'dr-g-red-blemish-clear-soothing-cream']
    },
    {
      id: 'laneige-lip-sleeping-mask-berry', brand: 'Laneige', name: 'Lip Sleeping Mask Berry',
      price: '480,000 VND', category: 'lip', tint: 'rose', shape: 'jar',
      description: 'A rich overnight lip mask that softens dry flakes and leaves lips feeling cushioned by morning.',
      badges: ['Overnight lip care', 'All skin types'],
      ingredients: [['Berry Fruit Complex', 'Antioxidant care', true], ['Shea Butter', 'Softening care', true], ['Murumuru Butter', 'Moisture seal', true], ['Vitamin C Derivative', 'Antioxidant support'], ['Glycerin', 'Hydration']],
      howTo: ['Apply a generous layer before sleep.', 'Leave on overnight.', 'Wipe away any excess in the morning.'],
      related: ['laneige-water-sleeping-mask-ex', 'torriden-dive-in-low-molecular-serum', 'cosmo8-soft-cotton-pads-120-pcs']
    },
    {
      id: 'vaseline-gluta-hya-serum-burst-lotion', brand: 'Vaseline', name: 'Gluta-Hya Serum Burst Lotion',
      price: '185,000 VND', category: 'body', tint: 'lav', shape: 'bottle',
      description: 'A lightweight body lotion with humectants and tone-supporting ingredients for everyday moisture.',
      badges: ['Body hydration', 'All skin types'],
      ingredients: [['Hyaluronic Acid', 'Hydration', true], ['Niacinamide', 'Tone support', true], ['Glutathione', 'Antioxidant care', true], ['Vaseline Jelly', 'Moisture seal'], ['Glycerin', 'Humectant']],
      howTo: ['Smooth over clean body skin.', 'Massage until absorbed.', 'Reapply to dry areas as needed.'],
      related: ['round-lab-birch-juice-sunscreen-spf50', 'laneige-water-sleeping-mask-ex', 'torriden-dive-in-low-molecular-serum']
    },
    {
      id: 'cosmo8-soft-cotton-pads-120-pcs', brand: 'COSMO8', name: 'Soft Cotton Pads 120 pcs',
      price: '75,000 VND', category: 'tools', tint: 'champ', shape: 'jar',
      description: 'Soft, low-lint cotton pads for toner, gentle cleansing and targeted skincare compresses.',
      badges: ['Skincare tool', 'All skin types'],
      ingredients: [['Pure Cotton', 'Soft absorbent material', '100%', true]],
      howTo: ['Saturate one pad with toner or remover.', 'Sweep gently without rubbing.', 'Dispose after one use.'],
      related: ['anua-heartleaf-77-soothing-toner', 'senka-perfect-whip-cleansing-foam', 'paula-s-choice-2-bha-liquid-exfoliant']
    }
  ];

  /* v1.8 — Catalog theo Figma "COSMO8 User App (Erewhon style)": sản phẩm thật trên cosmo8.co + ảnh sản phẩm
     (assets/img/products/*.jpg, xuất từ frame "_assets · ảnh sản phẩm"). Giữ nguyên ID cũ để tồn kho, yêu thích,
     đơn hàng và link cũ không vỡ; tên cũ được giữ làm alias để tìm kiếm / thẻ tĩnh vẫn khớp.
     Giá: theo Figma khi màn có hiện giá; sản phẩm Figma không ghi giá thì giữ giá demo cũ (chờ đối chiếu POS8). */
  var IMG = '../../assets/img/products/';
  var FIGMA_CATALOG = {
    'beauty-of-joseon-glow-deep-serum-rice-arbutin': { brand: 'Anua', name: 'PDRN Hyaluronic Acid Capsule 100 Serum 30ml', price: '829,000 VND', image: '03ab1d69',
      variants: [{ id: 'v-30ml', name: '30ml' }, { id: 'v-50ml', name: '50ml' }],   /* v2.4.0 — Figma: 30ml (829.000đ) · 50ml */
      description: 'Serum cấp ẩm với PDRN và hyaluronic acid dạng viên nang, giúp da căng mọng, mềm mịn và trông tươi tắn hơn.',
      badges: ['Cấp ẩm', 'Mọi loại da'], ingredients: [['PDRN', 'Hỗ trợ phục hồi, làm da căng mọng', '', true], ['Hyaluronic Acid', 'Cấp ẩm nhiều tầng', '', true], ['Niacinamide', 'Hỗ trợ đều màu da', '', true], ['Panthenol', 'Làm dịu'], ['Glycerin', 'Giữ ẩm']] },
    'torriden-dive-in-low-molecular-serum': { brand: 'JUMISO', name: 'Niacinamide 10% Serum 40ml', price: '589,000 VND', image: '264adcfc',
      description: 'Serum niacinamide 10% giúp làm đều màu da, se lỗ chân lông và kiểm soát dầu nhờn.',
      badges: ['Làm sáng', 'Da dầu · hỗn hợp'], ingredients: [['Niacinamide', 'Làm đều màu, se lỗ chân lông', '10%', true], ['Panthenol', 'Làm dịu', '', true], ['Glycerin', 'Giữ ẩm']] },
    'anua-heartleaf-77-soothing-toner': { price: '659,000 VND', image: '9fe37a94', name: 'Heartleaf 77% Soothing Toner 250ml',
      variants: [{ id: 'v-250ml', name: '250ml' }, { id: 'v-500ml', name: '500ml' }],   /* v2.4.0 — Figma giỏ hàng / tình trạng cửa hàng: 250ml · 500ml */
      description: 'Toner dạng nước dùng hằng ngày với 77% chiết xuất diếp cá, giúp làm tươi, làm dịu và chuẩn bị da cho các bước dưỡng tiếp theo. Dùng được cho mọi loại da, kể cả da dầu và da nhạy cảm.',
      badges: ['Mọi loại da', 'Làm dịu', 'Diếp cá 77%'] },
    'round-lab-birch-juice-sunscreen-spf50': { brand: 'La Roche-Posay', name: 'Anthelios UVAir SPF50+ 50ml', price: '629,000 VND', image: 'e6b61d08',
      description: 'Kem chống nắng phổ rộng SPF50+ kết cấu mỏng nhẹ như không khí, khô thoáng, phù hợp da nhạy cảm.',
      badges: ['SPF50+', 'Da nhạy cảm'], ingredients: [['Bộ lọc UVA/UVB phổ rộng', 'Bảo vệ khỏi tia UV', '', true], ['La Roche-Posay Thermal Water', 'Làm dịu', '', true], ['Glycerin', 'Giữ ẩm']] },
    'dr-g-red-blemish-clear-soothing-cream': { brand: 'mixsoon', name: 'Bean Cream 50ml', price: '829,000 VND', image: 'ae76ec7e',
      description: 'Kem dưỡng từ đậu nành lên men, nuôi dưỡng và làm mềm da, cho bề mặt da mịn màng hơn.',
      badges: ['Nuôi dưỡng', 'Da khô · thường'], ingredients: [['Chiết xuất đậu nành lên men', 'Nuôi dưỡng, làm mềm da', '', true], ['Ceramide', 'Củng cố hàng rào da', '', true], ['Glycerin', 'Giữ ẩm']] },
    'skin1004-madagascar-centella-ampoule': { brand: 'La Roche-Posay', name: 'Hyalu B5 Serum 30ml', image: '98d75341',
      description: 'Serum hyaluronic acid kết hợp vitamin B5 giúp cấp ẩm, làm dịu và hỗ trợ da trông đầy đặn hơn.',
      badges: ['Cấp ẩm', 'Da nhạy cảm'], ingredients: [['Hyaluronic Acid', 'Cấp ẩm', '', true], ['Vitamin B5 (Panthenol)', 'Làm dịu, phục hồi', '', true], ['Madecassoside', 'Làm dịu']] },
    'cosrx-advanced-snail-96-mucin-essence': { brand: 'mixsoon', name: 'Galactomyces Ferment Essence 100ml', price: '659,000 VND', image: '95e90359',
      description: 'Tinh chất lên men galactomyces giúp da sáng, mịn và căng bóng tự nhiên.',
      badges: ['Làm sáng', 'Mọi loại da'], ingredients: [['Galactomyces Ferment Filtrate', 'Làm sáng, làm mịn', '', true], ['Glycerin', 'Giữ ẩm']] },
    'laneige-water-sleeping-mask-ex': { brand: 'Cocoon', name: 'Mặt nạ bí đao 100ml', image: 'd70560d9',
      description: 'Mặt nạ bí đao giúp giảm dầu, làm thông thoáng lỗ chân lông và làm dịu da mụn.',
      badges: ['Giảm dầu', 'Da dầu · mụn'], ingredients: [['Chiết xuất bí đao', 'Giảm dầu, làm dịu', '', true], ['Rau má', 'Làm dịu', '', true], ['Tràm trà', 'Hỗ trợ da mụn']] },
    'senka-perfect-whip-cleansing-foam': { brand: 'CeraVe', name: 'Foaming Cleanser 236ml', price: '359,000 VND', image: '7254c8e8',
      description: 'Sữa rửa mặt tạo bọt cho da thường đến da dầu, làm sạch dầu thừa mà không làm khô da.',
      badges: ['Làm sạch', 'Da thường · dầu'], ingredients: [['Ceramide 1, 3, 6-II', 'Củng cố hàng rào da', '', true], ['Niacinamide', 'Làm dịu', '', true], ['Hyaluronic Acid', 'Giữ ẩm']] },
    'im-from-mugwort-essence-160ml': { brand: 'USOLAB', name: 'Bio Renaturation Repair Ampoule', image: 'c0c95301',
      description: 'Ampoule phục hồi giúp da khoẻ hơn, giảm cảm giác khô căng sau các bước điều trị.',
      badges: ['Phục hồi', 'Da nhạy cảm'], ingredients: [['Peptide complex', 'Hỗ trợ phục hồi', '', true], ['Panthenol', 'Làm dịu', '', true]] },
    'paula-s-choice-2-bha-liquid-exfoliant': { brand: 'Anua', name: 'Heartleaf Pore Control Cleansing Oil 200ml', price: '569,000 VND', image: '65292c3a', category: 'cleanser',
      description: 'Dầu tẩy trang diếp cá giúp hòa tan lớp trang điểm, kem chống nắng và bã nhờn trong lỗ chân lông.',
      badges: ['Tẩy trang', 'Mọi loại da'], ingredients: [['Chiết xuất diếp cá', 'Làm dịu', '', true], ['Dầu hạt jojoba', 'Hòa tan bã nhờn', '', true]] },
    'beauty-of-joseon-revive-eye-serum-ginseng-retinal': { brand: 'La Roche-Posay', name: 'Cicaplast B5 Serum 30ml', image: '1b1d185c', category: 'serum',
      description: 'Serum phục hồi với vitamin B5 và madecassoside, giúp da dịu và khoẻ hơn.',
      badges: ['Phục hồi', 'Da nhạy cảm'], ingredients: [['Panthenol 10%', 'Phục hồi', '10%', true], ['Madecassoside', 'Làm dịu', '', true]] },
    /* v2.4.0 — Figma PDP (53:29831): tên không kèm màu; Phân loại Mini 2g (hết hàng) · Fullsize 4g · Bộ đôi 2 × 4g; Màu sắc 5 ô (#07 Brick hết hàng).
       Giá Mini / Bộ đôi chưa có trong Figma → giả định 199.000đ / 649.000đ. */
    'laneige-lip-sleeping-mask-berry': { brand: '3CE', name: 'Gummy Oil Tint', price: '359,000 VND', image: 'e10a63d0',
      variants: [{ id: 'v-mini', name: 'Mini 2g', price: 199000, out: true }, { id: 'v-full', name: 'Fullsize 4g', price: 359000 }, { id: 'v-duo', name: 'Bộ đôi 2 × 4g', price: 649000 }],
      defaultVariant: 'v-full',
      shades: [{ id: '01', name: '#01 Rosy', hex: '#C9707A' }, { id: '02', name: '#02 Coral', hex: '#E07A5E' }, { id: '04', name: '#04 Peach', hex: '#EDA38A' }, { id: '07', name: '#07 Brick', hex: '#B5574A', out: true }, { id: '09', name: '#09 Taupe Drop', hex: '#6B2B3D' }],
      defaultShade: '09',
      description: 'Son tint dạng dầu cho đôi môi bóng mọng như thạch, màu lên chuẩn ngay từ lần thoa đầu và giữ màu lâu. Kết cấu mỏng nhẹ, không bết dính; dầu dưỡng giúp môi mềm mại, hạn chế khô và bong tróc suốt ngày dài. Thoa nhiều lớp để tăng độ đậm hoặc tán nhẹ cho hiệu ứng môi tự nhiên.',
      howTo: ['Thoa lên môi, tán nhẹ bằng đầu ngón tay'],
      badges: ['Bóng mọng', 'Lâu trôi', 'Dưỡng ẩm môi'], ingredients: [['Hệ dầu dưỡng', 'Giữ môi mềm', '', true]] },
    'vaseline-gluta-hya-serum-burst-lotion': { brand: 'Cocoon', name: 'Gel bí đao rửa mặt 140ml', price: '199,000 VND', image: '12393c2e', category: 'cleanser',
      description: 'Gel rửa mặt bí đao làm sạch dịu nhẹ, giảm dầu cho da dầu và da mụn.',
      badges: ['Làm sạch', 'Da dầu · mụn'], ingredients: [['Chiết xuất bí đao', 'Giảm dầu', '', true], ['Rau má', 'Làm dịu']] }
  };
  products.forEach(function (p) {
    var o = FIGMA_CATALOG[p.id]; if (!o) return;
    p.aliases = (p.aliases || []).concat([p.brand + ' ' + p.name]);
    Object.keys(o).forEach(function (k) { if (k !== 'image') p[k] = o[k]; });
    if (o.image) p.image = IMG + o.image + '.jpg';
  });

  function normalize(value) {
    return String(value || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
  }
  function clone(value) { return JSON.parse(JSON.stringify(value)); }
  function decorate(product) {
    if (!product) return null;
    var copy = clone(product);
    copy.inStock = product.inStock !== false;
    /* v1.4.1: thành phần dạng [tên, công dụng, %, key]. Một số dòng chỉ có cờ `true` ở vị trí % (thiếu %) nên bị hiện chữ "true" — chuẩn hoá về [tên, công dụng, '', true]. */
    if (copy.ingredients) copy.ingredients = copy.ingredients.map(function (i) { return i[2] === true ? [i[0], i[1], '', true] : i; });
    /* v1.4.1: phân loại dung tích luôn xếp tăng dần (15ml → 30ml → 50ml → 100ml), không phụ thuộc thứ tự khai báo. Tên không có số (VD "Hồng") thì giữ nguyên thứ tự. */
    if (copy.variants && copy.variants.length > 1) {
      var sz = function (v) { var m = /^\s*(\d+(?:[.,]\d+)?)\s*(ml|g|l|kg)\b/i.exec(v.name || ''); if (!m) return null; var n = parseFloat(m[1].replace(',', '.')), u = m[2].toLowerCase(); return u === 'l' || u === 'kg' ? n * 1000 : n; };
      if (copy.variants.every(function (v) { return sz(v) !== null; })) copy.variants.sort(function (a, b) { return sz(a) - sz(b); });
    }
    return copy;
  }
  function byId(id) {
    var wanted = normalize(id);
    for (var i = 0; i < products.length; i += 1) if (products[i].id === wanted) return decorate(products[i]);
    return null;
  }
  function find(value) {
    var wanted = normalize(value);
    for (var i = 0; i < products.length; i += 1) {
      var aliases = [products[i].id, products[i].brand + ' ' + products[i].name].concat(products[i].aliases || []);
      for (var j = 0; j < aliases.length; j += 1) if (normalize(aliases[j]) === wanted) return decorate(products[i]);
    }
    return null;
  }

  window.COSMO8_PRODUCTS = {
    all: function () { return products.map(decorate); },
    byId: byId,
    find: find,
    normalize: normalize
  };
})();
