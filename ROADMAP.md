# Fase pengembangan dan rilis portofolio

Target rilis pertama adalah satu URL HTTPS yang dapat dibuka perekrut dari ponsel, menampilkan profil Junior Arkenzo, dan mengarahkan pengunjung ke empat contoh pekerjaan. GitHub Pages dipilih sebagai target karena situs menggunakan HTML, CSS, dan aset lokal.

| Fase | Pekerjaan | Kriteria selesai |
| --- | --- | --- |
| 1. Kebutuhan dan konten | Tetapkan audiens, peran Fullstack Developer, keahlian JavaScript, C++, dan Python, serta empat proyek pilihan dalam PRD. | Setiap proyek memiliki kegunaan, bahasa utama, dan tujuan tautan yang jelas. |
| 2. Desain dan implementasi | Terapkan palet indigo–merah muda, potret dalam bingkai lengkung, navigasi, galeri proyek, dan bagian keahlian. | Versi lokal menampilkan foto dan keempat kartu. Tombol Lihat proyek mengarah ke galeri. |
| 3. Pengujian sebelum rilis | Buka versi terbaru melalui server HTTP lokal pada lebar 320, 390, dan 1440 piksel. Periksa potret, navigasi keyboard, fokus, kontras teks, serta tujuan keempat tautan kode. | Foto dan CSS termuat, wajah terlihat utuh, tidak ada gulir horizontal, dan semua tautan dapat digunakan. Perbaiki dan uji ulang setiap kegagalan. |
| 4. Rilis kode ke GitHub | Saat commit dan push diminta, ikuti aturan Git global pengguna. Periksa identitas commit, akun push, tujuan origin, riwayat remote, diff, serta hasil pengujian. | Remote menerima commit yang dimaksud pada branch tujuan. Catat hash rilis dan status working tree. |
| 5. Deploy dan verifikasi publik | Untuk rilis dari main, pilih Settings → Pages → Deploy from a branch → main → /(root). Tunggu deployment untuk commit rilis, lalu buka URL HTTPS yang ditampilkan Pages. | Deployment berhasil, URL dapat diakses tanpa login, foto dan CSS termuat dari URL publik, dan navigasi serta empat tautan proyek berfungsi pada ponsel dan desktop. Catat URL dan hash yang tayang. |

## Posisi saat roadmap dibuat

PRD dan implementasi awal tersedia di repo lokal. Pemeriksaan tata letak sebelumnya dilakukan sebelum foto profil dipasang. Langkah berikutnya adalah fase 3 dengan foto terbaru. Branch lokal main belum memiliki commit dan remote origin sudah terdaftar.

Jika verifikasi publik gagal, periksa log deployment dan jalur relatif aset. Rilis perbaikan melalui commit baru, lalu ulangi pemeriksaan pada URL publik. [Panduan sumber publikasi GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
