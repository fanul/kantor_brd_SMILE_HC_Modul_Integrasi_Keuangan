---
title: "Bagan alur digambar sendiri, bukan mermaid"
author: Fanul
date: 2026-12-10
branch: main
cost: { minutes: 1, tokens: 1706 }
id: l-0b321d78
scope: repo
status: active
src: agent
touches:
  - js/bagan/panel.js
  - js/bagan/kamera.js
  - js/bagan/tata.js
  - js/ui/flow.js
---

Mermaid dibuang because tidak punya kamera: Putar alur hanya mewarnai simpul, tidak bisa fokus atau zoom ke simpul yang sedang diputar, dan tata letaknya tidak bisa dikendalikan. Sekarang `js/bagan/parse.js` membaca sintaks mermaid yang sama (flowchart, state, ER) dari blok pre.mermaid, sehingga sumber diagram di sumber/halaman tidak diubah. `js/bagan/tata.js` dan `js/bagan/susun.js` menata simpul berlapis atau per kelompok, `js/bagan/kamera.js` mengatur geser, zoom dan perpindahan kamera, `js/bagan/panel.js` memutar langkah. Fungsi `sumberTeks` di `js/bagan/panel.js` wajib ada because pengurai HTML mengubah <br/> di dalam pre menjadi elemen; otherwise judul dan keterangan simpul menyatu jadi satu kata. Keterangan langkah melayang di dalam kanvas because di bawah kanvas ia keluar layar saat halaman digulir, dan kamera memusatkan simpul di area yang tidak tertutup keterangan.
