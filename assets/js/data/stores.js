/* Canonical prototype store catalog.
   POS/store services replace this adapter in production; screens only consume
   stable store IDs so list, favorites, product stock and details stay aligned. */
(function () {
  var stores = [
    {
      id: 'nguyen-hue', name: 'COSMO8 Nguyễn Huệ', shortName: 'Nguyễn Huệ',
      address: '72 Nguyễn Huệ, Phường Sài Gòn, TP. Hồ Chí Minh', distance: '1.2 km',
      hours: '09:00–22:00 daily', phone: '028 7300 8001', accent: 'rose', cafe: true,
      directions: 'https://www.google.com/maps/search/?api=1&query=72+Nguyen+Hue+Ho+Chi+Minh+City'
    },
    {
      id: 'thao-dien', name: 'COSMO8 Thảo Điền', shortName: 'Thảo Điền',
      address: '15 Quốc Hương, Phường An Khánh, TP. Hồ Chí Minh', distance: '3.8 km',
      hours: '09:00–21:30 daily', phone: '028 7300 8002', accent: 'ice', cafe: true,
      directions: 'https://www.google.com/maps/search/?api=1&query=15+Quoc+Huong+Ho+Chi+Minh+City'
    },
    {
      id: 'landmark', name: 'COSMO8 Landmark 81', shortName: 'Landmark 81',
      address: 'Vinhomes Central Park, Phường Thạnh Mỹ Tây, TP. Hồ Chí Minh', distance: '4.6 km',
      hours: '10:00–22:00 daily', phone: '028 7300 8003', accent: 'lav', cafe: true,
      directions: 'https://www.google.com/maps/search/?api=1&query=Landmark+81+Ho+Chi+Minh+City'
    },
    {
      id: 'crescent', name: 'COSMO8 Crescent Mall', shortName: 'Crescent Mall',
      address: '101 Tôn Dật Tiên, Phường Tân Mỹ, TP. Hồ Chí Minh', distance: '5.1 km',
      hours: '10:00–22:00 daily', phone: '028 7300 8004', accent: 'champ', cafe: true,
      directions: 'https://www.google.com/maps/search/?api=1&query=Crescent+Mall+Ho+Chi+Minh+City'
    },
    {
      id: 'vincom-dong-khoi', name: 'COSMO8 Vincom Đồng Khởi', shortName: 'Vincom Đồng Khởi',
      address: '72 Lê Thánh Tôn, Phường Sài Gòn, TP. Hồ Chí Minh', distance: '5.4 km',
      hours: '10:00–22:00 daily', phone: '028 7300 8005', accent: 'ice', cafe: false,
      directions: 'https://www.google.com/maps/search/?api=1&query=Vincom+Dong+Khoi+Ho+Chi+Minh+City'
    },
    {
      id: 'saigon-centre', name: 'COSMO8 Saigon Centre', shortName: 'Saigon Centre',
      address: '65 Lê Lợi, Phường Bến Thành, TP. Hồ Chí Minh', distance: '7.2 km',
      hours: '09:30–22:00 daily', phone: '028 7300 8006', accent: 'rose', cafe: false,
      directions: 'https://www.google.com/maps/search/?api=1&query=Saigon+Centre+Ho+Chi+Minh+City'
    },
    {
      id: 'estella', name: 'COSMO8 Estella Place', shortName: 'Estella Place',
      address: '88 Song Hành, Phường An Phú, TP. Hồ Chí Minh', distance: '9.1 km',
      hours: '10:00–22:00 daily', phone: '028 7300 8007', accent: 'champ', cafe: false,
      directions: 'https://www.google.com/maps/search/?api=1&query=Estella+Place+Ho+Chi+Minh+City'
    },
    {
      id: 'aeon-tan-phu', name: 'COSMO8 Aeon Tân Phú', shortName: 'Aeon Tân Phú',
      address: '30 Bờ Bao Tân Thắng, Phường Tây Thạnh, TP. Hồ Chí Minh', distance: '11.5 km',
      hours: '10:00–22:00 daily', phone: '028 7300 8008', accent: 'lav', cafe: false,
      directions: 'https://www.google.com/maps/search/?api=1&query=Aeon+Tan+Phu+Ho+Chi+Minh+City'
    },
    {
      id: 'van-hanh', name: 'COSMO8 Vạn Hạnh Mall', shortName: 'Vạn Hạnh Mall',
      address: '11 Sư Vạn Hạnh, Phường Hòa Hưng, TP. Hồ Chí Minh', distance: '8.0 km',
      hours: '09:30–22:00 daily', phone: '028 7300 8009', accent: 'ice', cafe: false,
      directions: 'https://www.google.com/maps/search/?api=1&query=Van+Hanh+Mall+Ho+Chi+Minh+City'
    },
    {
      id: 'go-vap', name: 'COSMO8 Gò Vấp', shortName: 'Gò Vấp',
      address: '242 Quang Trung, Phường Gò Vấp, TP. Hồ Chí Minh', distance: '12.3 km',
      hours: '09:00–21:30 daily', phone: '028 7300 8010', accent: 'rose', cafe: false,
      directions: 'https://www.google.com/maps/search/?api=1&query=242+Quang+Trung+Ho+Chi+Minh+City'
    }
  ];

  function normalize(value) {
    return String(value || '').toLowerCase().normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd')
      .replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
  }

  function clone(value) { return JSON.parse(JSON.stringify(value)); }

  function byId(id) {
    var wanted = normalize(id);
    for (var i = 0; i < stores.length; i += 1) {
      if (stores[i].id === wanted) return clone(stores[i]);
    }
    return null;
  }

  function find(value) {
    var wanted = normalize(value).replace(/^cosmo8-/, '');
    for (var i = 0; i < stores.length; i += 1) {
      var candidates = [stores[i].id, stores[i].name, stores[i].shortName, stores[i].address];
      for (var j = 0; j < candidates.length; j += 1) {
        var candidate = normalize(candidates[j]).replace(/^cosmo8-/, '');
        if (candidate === wanted || candidate.indexOf(wanted) === 0 || wanted.indexOf(candidate) === 0) {
          return clone(stores[i]);
        }
      }
    }
    return null;
  }

  window.COSMO8_STORES = {
    all: function () { return clone(stores); },
    byId: byId,
    find: find,
    normalize: normalize
  };
})();
