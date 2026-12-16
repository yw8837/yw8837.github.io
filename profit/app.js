(function () {
  'use strict';

  // 요율 출처: 래피드 수수료 FAQ · 래피드 요금 안내(llms.txt), 크몽 전문가센터 '판매 수수료 정책'
  // 확인 2026-12-16. 수수료에 붙는 부가세 10%까지 반영한 값을 씁니다.
  var PLANS = {
    rap_free:  { label: '래피드 Free',           short: 'Free',  sell: 0.016, pg: 0.029, monthly: 0 },
    rap_lite:  { label: '래피드 Lite',           short: 'Lite',  sell: 0.046, pg: 0.029, monthly: 0 },
    rap_pro_m: { label: '래피드 Pro (월 결제)',  short: 'Pro',   sell: 0.016, pg: 0.029, monthly: 30000 },
    rap_pro_y: { label: '래피드 Pro (연 결제)',  short: 'Pro',   sell: 0.016, pg: 0.029, monthly: 24000 },
    kmong:     { label: '크몽',                  short: '크몽',  kmong: true }
  };
  var ORDER = ['rap_free', 'rap_lite', 'rap_pro_m', 'rap_pro_y', 'kmong'];
  var VAT = 0.1;

  function won(n) {
    var neg = n < 0;
    var v = Math.round(Math.abs(n)).toLocaleString('ko-KR');
    return (neg ? '−' : '') + v + '원';
  }
  function pct(n) { return (n * 100).toFixed(2) + '%'; }
  function round(x) { return Math.round(x); }

  // 크몽 서비스 이용료: 구간별로 나눠 적용 (70만 원까지 16.4% · 70만~200만 원 9.4% · 200만 원 초과 4.4%)
  function kmongService(price) {
    var t1 = Math.min(price, 700000) * 0.164;
    var t2 = Math.min(Math.max(price - 700000, 0), 1300000) * 0.094;
    var t3 = Math.max(price - 2000000, 0) * 0.044;
    return t1 + t2 + t3;
  }

  function orderFee(key, price) {
    var p = PLANS[key];
    var sell, pg, vat;
    if (p.kmong) {
      sell = round(kmongService(price));
      pg = round(price * 0.033);
      vat = round((kmongService(price) + price * 0.033) * VAT);
    } else {
      sell = round(price * p.sell);
      pg = round(price * p.pg);
      vat = round((price * p.sell + price * p.pg) * VAT);
    }
    var fee = sell + pg + vat;
    return {
      sell: sell, pg: pg, vat: vat, fee: fee,
      net: price - fee,
      rate: price > 0 ? fee / price : 0,
      monthly: p.monthly || 0
    };
  }

  function monthNet(key, price, count) {
    var f = orderFee(key, price);
    return price * count - f.fee * count - f.monthly;
  }

  var $ = function (id) { return document.getElementById(id); };
  var priceEl = $('price'), countEl = $('count');
  var errEl = $('err');

  function digits(v) { return String(v).replace(/[^0-9]/g, ''); }

  // 입력칸에 천 단위 꿈표. 커서가 끝에 있을 때만 다시 쓴다(중간 수정 커서 튐 방지)
  function formatInt(el, useComma) {
    var d = digits(el.value);
    var out = d ? (useComma ? parseInt(d, 10).toLocaleString('ko-KR') : String(parseInt(d, 10))) : '';
    if (out !== el.value) {
      var atEnd = el.selectionStart === el.value.length;
      el.value = out;
      if (atEnd) { try { el.setSelectionRange(out.length, out.length); } catch (e) {} }
    }
  }

  function readInputs() {
    var pd = digits(priceEl.value), cd = digits(countEl.value);
    var price = pd === '' ? NaN : parseInt(pd, 10);
    var count = cd === '' ? 0 : parseInt(cd, 10);
    var msg = '';
    if (isNaN(price) || price < 1) msg = '판매가를 1원 이상 숫자로 넣어 주세요.';
    else if (price > 100000000) msg = '판매가는 1억 원까지만 계산합니다.';
    else if (isNaN(count) || count < 0) msg = '판매 건수를 0 이상 숫자로 넣어 주세요.';
    else if (count > 100000) msg = '판매 건수는 100,000건까지 계산합니다.';
    if (msg) {
      errEl.textContent = msg;
      errEl.hidden = false;
      return null;
    }
    errEl.hidden = true;
    return { price: price, count: count, key: document.querySelector('input[name="plan"]:checked').value };
  }

  function render() {
    var v = readInputs();
    if (!v) return;
    var price = v.price, count = v.count, key = v.key, plan = PLANS[key];
    var f = orderFee(key, price);

    // 건당
    $('net1').textContent = won(f.net);
    $('rate1').textContent = '판매가의 ' + pct(f.rate) + '가 나갑니다';
    $('c_price').textContent = won(price);
    $('l_sell').textContent = plan.kmong ? '서비스 이용료 (구간별)' : '판매 수수료 ' + (plan.sell * 100).toFixed(1) + '%';
    $('c_sell').textContent = '−' + won(f.sell).replace('−', '');
    $('l_pg').textContent = plan.kmong ? '결제망 이용료 3.3%' : '카드 결제 수수료 2.9%';
    $('c_pg').textContent = '−' + won(f.pg);
    $('c_vat').textContent = '−' + won(f.vat);
    $('c_fee').textContent = '−' + won(f.fee);
    $('c_net').textContent = won(f.net);

    // 한 달
    var gross = price * count;
    var feeAll = f.fee * count;
    var sub = f.monthly;
    var netAll = gross - feeAll - sub;
    $('cap2').textContent = '한 달 (' + count.toLocaleString('ko-KR') + '건)';
    $('m_gross').textContent = won(gross);
    $('m_fee').textContent = '−' + won(feeAll);
    $('m_sub').textContent = sub ? '−' + won(sub) : '0원';
    $('m_net').textContent = won(netAll);

    // 비교표
    var rows = ORDER.map(function (k) {
      return { key: k, net1: orderFee(k, price).net, netM: monthNet(k, price, count) };
    });
    var best = Math.max.apply(null, rows.map(function (r) { return r.netM; }));
    var bestKeys = rows.filter(function (r) { return r.netM === best; }).map(function (r) { return r.key; });

    var tb = $('cmpTable').querySelector('tbody');
    tb.innerHTML = '';
    rows.forEach(function (r) {
      var tr = document.createElement('tr');
      if (r.netM === best) tr.className = 'best';
      if (r.key === key) tr.className += (tr.className ? ' ' : '') + 'picked';
      var diff = best - r.netM;
      tr.innerHTML =
        '<td>' + PLANS[r.key].label + '</td>' +
        '<td>' + won(r.net1) + '</td>' +
        '<td>' + won(r.netM) + '</td>' +
        '<td class="diff">' + (diff === 0 ? '0원' : '−' + won(diff)) + '</td>';
      tb.appendChild(tr);
    });

    var lead = $('cmpLead');
    if (count < 1) {
      lead.textContent = '건수가 0이라 한 달 비교가 비어 있습니다. 1건 이상 넣으면 한 달 기준으로 비교합니다.';
    } else if (bestKeys.indexOf(key) > -1) {
      lead.textContent = '지금 고른 ' + plan.label + '가 이 조건에서 가장 많이 남습니다. 다른 걸로 바꿔도 더 남지 않습니다.';
    } else {
      var bestLabel = bestKeys.map(function (k) { return PLANS[k].label; }).join(' 또는 ');
      lead.textContent = plan.label + ' 대신 ' + bestLabel + '로 바꾸면 한 달 ' +
        won(best - monthNet(key, price, count)) + ' 더 남습니다.';
    }

    // Lite ↔ Pro 갈아타는 지점 (요율만)
    var liteRate = 0.046 + 0.029, proRate = 0.016 + 0.029;
    var diffRate = (liteRate - proRate) * (1 + VAT);
    var beM = Math.ceil(30000 / diffRate), beY = Math.ceil(24000 / diffRate);
    $('beLine').textContent = won(beM) + '(월 결제) · ' + won(beY) + '(연 결제)';

    // 래피드 한도
    var box = $('limitBox');
    if (plan.kmong) {
      box.hidden = true;
    } else {
      box.hidden = false;
      var n1 = Math.floor(100000 / price), n2 = Math.floor(1000000 / price);
      var where;
      if (gross <= 100000) where = '초기 한도 10만 원 안에 들어옵니다.';
      else if (gross <= 1000000) where = '초기 한도를 넘습니다. 판매자 정보를 먼저 등록해야 합니다.';
      else where = '등록 후 한도(100만 원)도 넘습니다. 한도 확대 심사가 필요합니다.';
      var hi = n1 < 1 ? '<b>1건도 못 팝니다</b>' : '<b>' + n1 + '건</b>, 등록하면 <b>' + n2 + '건</b>까지입니다';
      $('limitText').innerHTML =
        '래피드는 처음 <b>월 10만 원</b>, 판매자 정보를 등록하면 <b>월 100만 원</b>까지 팔 수 있습니다. ' +
        won(price) + '짜리는 초기 한도로 ' + hi + '. ' +
        '지금 입력한 ' + count + '건은 ' + won(gross) + '이라 ' + where;
    }

    window.__lastCopy = buildCopy(price, count, plan, f, netAll, bestKeys, best);
    var cbox = $('copybox');
    if (!cbox.hidden) cbox.textContent = window.__lastCopy;
  }

  function buildCopy(price, count, plan, f, netAll, bestKeys, best) {
    var lines = [];
    lines.push('판매가 ' + won(price) + ' · 월 ' + count + '건 · ' + plan.label);
    lines.push('건당 수수료 ' + won(f.fee) + ' → 실수령 ' + won(f.net) + ' (' + pct(f.rate) + ')');
    lines.push('한 달 ' + won(price * count) + ' 팔면 실수령 ' + won(netAll));
    if (count > 0) {
      lines.push('이 조건에서 가장 많이 남는 곳: ' + bestKeys.map(function (k) { return PLANS[k].label; }).join(', ') + ' (' + won(best) + ')');
    }
    lines.push('yw8837.github.io/profit/');
    return lines.join('\n');
  }

  // 입력
  document.getElementById('calc').addEventListener('input', function (e) {
    if (e.target === priceEl) formatInt(priceEl, true);
    else if (e.target === countEl) formatInt(countEl, false);
    render();
  });
  document.getElementById('calc').addEventListener('change', render);
  document.getElementById('calc').addEventListener('blur', function (e) {
    if (e.target === priceEl) formatInt(priceEl, true);
  }, true);
  document.getElementById('presets').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-p]');
    if (!b) return;
    priceEl.value = b.getAttribute('data-p');
    render();
  });

  // 복사
  $('copyBtn').addEventListener('click', function () {
    var text = window.__lastCopy || '';
    var box = $('copybox');
    box.hidden = false;
    box.textContent = text;
    var done = function () {
      var c = $('copied');
      c.hidden = false;
      setTimeout(function () { c.hidden = true; }, 1800);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, function () { selectBox(box); });
    } else {
      selectBox(box);
    }
  });
  function selectBox(box) {
    var r = document.createRange();
    r.selectNodeContents(box);
    var s = window.getSelection();
    s.removeAllRanges();
    s.addRange(r);
  }

  render();
})();
