# v201: demette linye sırası (23.12.2026)

- Kullanıcı kuralı: yan yana giden linyelerden önce biten duvardan en uzakta, en uzağa giden duvarın dibinde olur. Devam eden linye, yanındaki bittiğinde yer değiştirmez.
- Önceden tersiydi: önce biten duvar tarafındaydı.
- Sonucu: biten linyenin sembole inen kısa ucu, duvar dibinden devam eden linyelerin üstünden geçer. Bu geçişler kesişme uyarısına sayılmaz; uyarı yalnız demetlerin birbirini kesmesi içindir.
- Yalnız "En kısa" güzergâhta geçerli; "Hol üzerinden" düzenleri değişmedi.
- Test: test_v200.js (sıra kuralı, fırın / bulaşık örneği).
- İstisna: demetten ayrılıp duvarı delerek arkadaki odaya geçen linye duvar tarafında kalır; dışa alınsa bütün demeti keserdi (MEGEP 2.2.7: hatlar kesişmez).
