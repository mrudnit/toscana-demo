// Toscana Nitra, demo
// čas v Nitre v prvom obraze. Deň → noc dávajú farby sekcií (bez prelínania).
(function () {
  var root = document.documentElement;

  /* ---------- čas v Nitre ---------- */
  function clock() {
    var parts = new Intl.DateTimeFormat('sk-SK', { timeZone: 'Europe/Bratislava', weekday: 'long', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date());
    var o = {}; parts.forEach(function (p) { o[p.type] = p.value; });
    document.querySelector('.now-text').textContent = o.weekday.charAt(0).toUpperCase() + o.weekday.slice(1) + ', ' + o.hour + ':' + o.minute + ' v Nitre';
  }
  clock();
  setInterval(clock, 30000);

})();
