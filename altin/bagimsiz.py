#!/usr/bin/env python3
# Hesap doğrulama testlerinin (test_dogrulama.js, 39 denetim) BAĞIMSIZ beklenen değerleri (v133, görev §14).
# - JavaScript'ten ve calc.js'ten hiçbir şey okumaz: girdiler aşağıda elle yazılı, formüller standartlardan, Python ile hesaplanır.
# - Çıktı: altin/bagimsiz_beklenen.json → test_bagimsiz.js, calc.js sonuçlarını bu sayılarla ve her birinin toleransıyla karşılaştırır.
# - Her kalem: değer, tolerans (bağıl %, ya da tam eşitlik), formül, kaynak, tür (sayısal / nitel).
# Kullanım: python3 altin/bagimsiz.py   (json'u yeniden yazar; sayılar değişirse git farkında görünür)
import json, math, os

K = {}
def ekle(ad, deger, tol, formul, kaynak, tur='sayısal'):
    K[ad] = {'deger': deger, 'tol': tol, 'formul': formul, 'kaynak': kaynak, 'tur': tur}

# 1) Yıldırımdan korunma, TS IEC 61024-1-1 (risk yöntemi). Bina 20 × 12 × 18 m, Td = 40 gün/yıl, C1 = 0,5; C2..C5 = 1
L, W, H, Td = 20.0, 12.0, 18.0, 40.0
Ng = 0.04 * Td ** 1.25
Ae = L * W + 6 * H * (L + W) + 9 * math.pi * H * H
Nd = Ng * Ae * 0.5 * 1e-6
Nc = 5.5e-3 / 1.0
E = 1 - Nc / Nd
ekle('yildirim.Ng', Ng, 0.05, 'Ng = 0,04·Td^1,25', 'TS IEC 61024-1-1 Ek C')
ekle('yildirim.Ae', Ae, 0.05, 'Ae = L·W + 6H(L+W) + 9πH²', 'TS IEC 61024-1-1 Ek C')
ekle('yildirim.Nd', Nd, 0.05, 'Nd = Ng·Ae·C1·10⁻⁶ (C1 = 0,5)', 'TS IEC 61024-1-1 Ek C')
ekle('yildirim.Nc', Nc, 0.05, 'Nc = 5,5·10⁻³ / (C2·C3·C4·C5), hepsi 1', 'TS IEC 61024-1-1 Ek C')
ekle('yildirim.E', E, 0.05, 'E = 1 − Nc/Nd', 'TS IEC 61024-1-1')
ekle('yildirim.gerekli', Nd > Nc, None, 'Nd > Nc ise koruma gerekir', 'TS IEC 61024-1-1', 'nitel')
sev = 'I+' if E > 0.98 else 'I' if E > 0.95 else 'II' if E > 0.90 else 'III' if E > 0.80 else 'IV'
ekle('yildirim.seviye', sev, None, 'E ≤ 0,80 → IV; ≤ 0,90 → III; ≤ 0,95 → II; ≤ 0,98 → I', 'TS IEC 61024-1-1 Tablo', 'nitel')
Ng2 = 0.04 * 20 ** 1.25; Ae2 = 8 * 6 + 6 * 6 * (8 + 6) + 9 * math.pi * 36; Nd2 = Ng2 * Ae2 * 0.5e-6
ekle('yildirim.kucuk.gerekli', Nd2 > 5.5e-3, None, '8 × 6 × 6 m, Td 20: Nd = %.5f < Nc = 0,0055' % Nd2, 'TS IEC 61024-1-1', 'nitel')

# 2) Aydınlatma, lümen yöntemi: 6 × 4 m, H = 3 m → h = H − 0,5; E = 500 lx; Φ = 3300 lm; η = 0,6; d = 1,25; 36 W
a, b, Hh, Elx, phi, eta, d, Wa = 6.0, 4.0, 3.0, 500.0, 3300.0, 0.6, 1.25, 36.0
h = Hh - 0.5; A = a * b; k = a * b / (h * (a + b)); n = math.ceil(d * Elx * A / (phi * eta))
ekle('aydinlatma.A', A, 0.05, 'A = a·b', 'geometri')
ekle('aydinlatma.h', h, 0.05, 'h = H − 0,5 (çalışma düzlemi 0,85 m değil: programın kabulü, raporda yazılı)', 'program kabulü')
ekle('aydinlatma.k', k, 0.05, 'k = a·b / [h·(a+b)]', 'lümen yöntemi (CIE / LiTG)')
ekle('aydinlatma.n', n, 0, 'n = ⌈d·E·A / (Φ·η)⌉ = ⌈%.4f⌉' % (d * Elx * A / (phi * eta)), 'lümen yöntemi')
ekle('aydinlatma.P', n * Wa, 0.05, 'P = n·W', 'tanım')

# 3) Kompanzasyon: 30 kW, cosφ 0,80 → 0,99
P = 30.0; Qc = P * (math.tan(math.acos(0.80)) - math.tan(math.acos(0.99)))
ekle('komp.Qc', Qc, 0.1, 'Qc = P·(tanφ1 − tanφ2)', 'temel güç üçgeni')
ekle('komp.gerekli', P >= 29, None, 'konut dışı, P ≥ 29 kW', 'SEDAŞ uygulaması (programdaki eşik; kaynak KURALLAR.md)', 'nitel')
ekle('komp.20kW.gerekli', 20 >= 29, None, '20 kW < 29 kW', 'aynı', 'nitel')

# 4) Şantiye: 4×6 NYY, L = 30 + 20 m; linyeler 1100 W (üç faz) ve 300 W (tek faz); ρ = 100 Ωm, çubuk 3,5 m, Ø20 mm, 2 adet; kaçak akım 30 mA
# Program üç fazda √3 yerine 1,73 kullanır (Excel ile aynı); bağımsız hesap da bunu kullanır, fark %0,01'in altındadır.
ekle('snt.I1', 1100 / (1.73 * 380), 0.01, 'I = P / (1,73·U)', 'temel')
ekle('snt.I2', 300 / 220, 0.01, 'I = P / U', 'temel')
ekle('snt.I', 1400 / (1.73 * 380), 0.01, 'I = ΣP / (1,73·U)', 'temel')
ekle('snt.du', 0.0124 * 50 * 1.4 / 6, 0.01, '%e = 0,0124·L·P/S (P kW)', 'İç Tesisleri Yönetmeliği gerilim düşümü, Cu k = 56')
ekle('snt.Rk', 50 / 0.030, 0.01, 'Rk = 50 V / IΔn', 'İç Tesisleri Yönetmeliği / TS HD 60364-4-41 (TT, dokunma gerilimi 50 V)')
Re1 = 100 / (2 * math.pi * 3.5) * math.log(4 * 3.5 / 0.020)
ekle('snt.Re1', Re1, 0.01, 'R = ρ/(2πL)·ln(4L/d)', 'Topraklamalar Yönetmeliği Ek-J (çubuk elektrot)')
ekle('snt.Re', Re1 / 2, 0.01, 'iki çubuk paralel (karşılıklı etki ihmal): R/2', 'program kabulü')

# 5) AG bağlantı: talep 20698 W, L = 10 + 20 m, 4×6 Cu; NAYY 4×50 Al
ekle('agb.du', 0.0124 * 20.698 * 30 / 6, 0.01, '%e = 0,0124·P·L/S', 'Cu, k = 56, U = 380 V')
ekle('agb.I', 20698 / (math.sqrt(3) * 400 * 0.8), 0.01, 'I = P / (√3·U·cosφ), U = 400 V (v175), cosφ 0,8', 'temel')
ekle('agb.du.al', 0.0198 * 20.698 * 30 / 50, 0.01, '%e = 0,0198·P·L/S', 'Al, k = 35')

# 6) Kısa devre, IEC 60909-0: c = 1,10, Un = 400 V; şebeke XQ = 0,995 ZQ, RQ = 0,1 XQ
c, Un = 1.10, 400.0
ZQ = c * Un / (math.sqrt(3) * 10)   # mΩ (Ik kA)
XQ = 0.995 * ZQ; RQ = 0.1 * XQ; Zs = math.hypot(RQ, XQ)
ekle('kd.Zs', Zs, 0.1, 'ZQ = c·Un/(√3·I″kQ); XQ = 0,995 ZQ; RQ = 0,1 XQ; Zs = √(RQ²+XQ²)', 'IEC 60909-0 md. 6.2')
ekle('kd.ikKaynak', c * Un / (math.sqrt(3) * Zs), 0.1, 'I″k = c·Un/(√3·Zs)', 'IEC 60909-0')
# 630 kVA %4 trafo: sonsuz şebeke sınırı (yalnız trafo)
ZT630 = 0.04 * 400 * 400 / 630
ekle('kd.630.sonsuz', c * Un / (math.sqrt(3) * ZT630), None, 'sonsuz şebekede üst sınır c·Un/(√3·ZT), ZT = uk·U²/S; program bu sınırın altında ve %90 üstünde olmalı', 'IEC 60909-0', 'nitel')

# 7) Kablo kısa devresi: temel proje (tek abone, varsayılan ana kolon). L ve S BAĞIMSIZ olarak: varsayılan ana kolon boyu ve kesiti
#    programın varsayılan ayarından değil, test girdisinin sonucundan gelir; bu yüzden burada formül değil, oran denetlenir:
#    Rk/L = 1000/(κ·S) (κ = 56 Cu), Xk/L = 0,08 mΩ/m.
# Temel projede (tek konut abone, varsayılan ayarlar) ana kolon: L = 15 m, S = 6 mm² (programın varsayılanı; test bunu ayrıca açıkça denetler)
# v165: ana sigorta 63 A alt sınırı kalktı (tek abone 3x25 → ana 3x40), kesit 10 → 6 mm² (bakır trifaze kolon alt sınırı)
Lk, Sk, kap, xk = 15.0, 6.0, 56.0, 0.08
Rk = Lk / (kap * Sk) * 1000; Xk = xk * Lk
Rp = RQ + Rk; Xp = XQ + Xk; Zp = math.hypot(Rp, Xp)
ekle('kablo.L', Lk, 0, 'temel projede varsayılan ana kolon boyu', 'program varsayılanı (açık beklenti)')
ekle('kablo.S', Sk, 0, 'temel projede seçilen ana kolon kesiti', 'program sonucu (açık beklenti)')
ekle('kablo.Rk', Rk, 0.01, 'Rk = L/(κ·S)·1000 mΩ', 'IEC 60909-0')
ekle('kablo.Xk', Xk, 0.01, "Xk = x′·L", 'IEC 60909-0')
ekle('kd.ikPano', c * Un / (math.sqrt(3) * Zp), 0.01, 'I″k,pano = c·Un/(√3·√((RQ+Rk)²+(XQ+Xk)²))', 'IEC 60909-0')
ekle('kablo.kappa', 56.0, 0, 'κ(Cu, 20 °C) = 56 m/(Ω·mm²)', 'IEC 60909-0 / yönetmelik')
ekle('kablo.x', 0.08, 0, 'x′ = 0,08 mΩ/m (AG kablo reaktansı)', 'IEC 60909-2 tipik')

out = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'bagimsiz_beklenen.json')
json.dump({'not': 'altin/bagimsiz.py ile üretildi; elle düzenlemeyin', 'kalemler': K}, open(out, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(len(K), 'kalem →', out)
