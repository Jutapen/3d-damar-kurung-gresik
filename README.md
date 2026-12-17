# Petualangan 3D Damar Kurung Gresik

Media pembelajaran interaktif berbasis web 3D untuk siswa Sekolah Dasar (SD) guna mengenal **Damar Kurung**, lentera kertas segi empat khas Kabupaten Gresik, Jawa Timur, beserta 4 tradisi budaya lokal yang dilukis pada setiap sisinya.

## Fitur Utama

- **Model Lentera 3D Proporsional (3:4)**: Rangka kayu, atap limas berundak merah terakota, rumbai sudut, lilin menyala di bagian dalam, serta 4 panel ilustrasi berbingkai motif tumpal yang tidak terdistorsi.
- **Kartu Cerita Budaya**: Setiap sisi lentera dilengkapi penjelasan ramah siswa SD, kotak *Tahukah Kamu?*, kosakata budaya lokal, dan tombol **Bacakan Cerita** (Web Speech API `id-ID`).
- **Kuis Tebak Budaya (4 Soal Acak)**: Siswa membaca atau mendengarkan petunjuk, memutar lentera 3D, lalu memilih sisi gambar yang sesuai. Dilengkapi skor langsung, umpan balik jawaban benar/salah, dan efek suara lembut berbasis Web Audio API.
- **Mode Suasana Malam & Senja**: Pilihan tema **Malam** (langit malam dengan cahaya lentera) dan **Senja** (nuansa kertas hangat), keduanya dirancang memenuhi standar kontras WCAG AA.
- **Kontrol Lengkap & Aksesibel**: Mendukung sentuhan/mouse (OrbitControls + klik sisi panel), pintasan keyboard (`Panah Kiri/Kanan`, angka `1`-`4`, `Escape`), sakelar lampu lilin, putar otomatis, jeda gerak latar (`prefers-reduced-motion`), serta layar penuh.

## 4 Sisi Budaya Gresik

| Sisi | Tradisi | Kategori | Aset Ilustrasi |
| :--- | :--- | :--- | :--- |
| 1 | **Pesta Kue Pudak** | Kuliner Tradisional | `assets/images/pesta-pudak.jpg` |
| 2 | **Tari Siwalan** | Seni Tari Daerah | `assets/images/tari-siwalan.jpg` |
| 3 | **Pesta Bandeng** | Tradisi Pesisir | `assets/images/pesta-bandeng.jpg` |
| 4 | **Pembuatan Damar Kurung** | Seni Kriya Lentera | `assets/images/damar-kurung.jpg` |

## Struktur Repositori

```text
.
├── .github/
│   └── workflows/
│       └── deploy.yml          # Auto-deploy ke GitHub Pages
├── assets/
│   └── images/
│       ├── damar-kurung.jpg
│       ├── pesta-bandeng.jpg
│       ├── pesta-pudak.jpg
│       └── tari-siwalan.jpg
├── src/
│   ├── data/
│   │   └── culture.js          # Data cerita, fakta, kosakata, & petunjuk kuis
│   ├── js/
│   │   ├── app.js              # Manajemen state, kuis, navigasi, & aksesibilitas
│   │   ├── audio.js            # Narasi suara id-ID & efek suara Web Audio
│   │   └── lantern3d.js        # Scene Three.js, tekstur tumpal, & kontrol 3D
│   └── styles/
│       └── main.css            # Token desain Malam/Senja & layout responsif
├── DESIGN.md                   # Spesifikasi sistem desain & catatan keputusan
├── index.html                  # Halaman utama aplikasi
├── LICENSE                     # Lisensi MIT
├── package.json                # Skrip server lokal
└── README.md
```

## Cara Menjalankan Secara Lokal

Karena aplikasi menggunakan ES Modules (`type="module"`), jalankan melalui server HTTP lokal (bukan klik ganda `file://`):

```bash
# Menggunakan Node.js (npx)
npx serve . -l 5173
```

Atau menggunakan Python 3:

```bash
python -m http.server 5173
```

Lalu buka `http://localhost:5173` di peramban.

## Cara Push ke GitHub & Aktifkan GitHub Pages

```bash
git init
git add .
git commit -m "feat: initial 3D Damar Kurung Gresik interactive learning app"
git branch -M main
git remote add origin https://github.com/<username>/3d-damar-kurung-gresik.git
git push -u origin main
```

Setelah di-push, buka **Settings > Pages > Build and deployment > Source** lalu pilih **GitHub Actions**. Workflow `.github/workflows/deploy.yml` akan otomatis memublikasikan aplikasi ini ke GitHub Pages.

## Lisensi

Proyek ini dirilis dengan lisensi [MIT](LICENSE).
