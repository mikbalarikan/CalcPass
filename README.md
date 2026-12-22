# CalcPass

Türkçe, çevrimdışı bilimsel hesap makinesi. Tarayıcıda çalışır. Windows sürümünde ders anlatırken pencereyi slaytların üzerinde tutabilirsiniz.

**[Kurulumsuz HTML’yi indir](https://github.com/mikbalarikan/CalcPass/releases/latest/download/CalcPass.html)** · **[Windows x64 ZIP’i indir](https://github.com/mikbalarikan/CalcPass/releases/latest/download/CalcPass-Windows-x64.zip)** · [Sürüm notları](https://github.com/mikbalarikan/CalcPass/releases/latest)

![CalcPass ekranında √5 için ilk yineleme ve 2,25 sonucu](docs/CalcPass-Onizleme.png)

## Hemen kullanın

- **Tarayıcı** — Derlenmiş `CalcPass.html` dosyasını güncel Edge, Chrome veya Firefox ile açın. Sunucu, oturum veya internet bağlantısı gerekmez.
- **Windows x64** — ZIP’in tamamını bir klasöre çıkarıp `CalcPass.exe` dosyasını açın. Üstte tut düğmesi sunum içindir. Yan panel simgesiyle mini ve tam görünüm arasında geçiş yapın. Windows 10 veya 11, .NET Framework 4.8 ve Edge WebView2 Runtime gerekir. Derleme imzasızdır.
- **Kaynak kod** — Kaynak paketindeki `index.html` geliştirme girişidir. Çift tıklanabilir dosyayı üretmek için aşağıdaki derleme adımlarını uygulayın.

## Bir dakikada √5

Tam görünümde **Adım adım √5** kartını açın. Başlangıç değeri 2,5 ve yineleme fonksiyonu `(x+5/x)/2` hazır gelir. **Sonraki adım** ile 2,25 ve ardından 2,23611111111111 değerlerine ulaşın. Her satırdaki |x² − 5| önceki adıma göre nasıl değişiyor? Aynı başlangıçla `5/x` seçildiğinde döngü oluşur.

Ana ekranda aynı deneyi yapmak için `2,5` yazıp Enter’a basın. Sonra `(5/Ans+Ans)/2` yazın. Her Enter yeni bir adım hesaplar. Sadece ekranda gösterilen basamak sayısını değiştirmek hesap belleğini yuvarlamaz.

## Kullanım

| İşlem | Örnek |
| --- | --- |
| Ondalık ve parametreler | `log(8;2)` → 3. Hem 2,5 hem 2.5 geçerli. |
| Açı | DEG ile `sin(30)`, RAD ile `sin(π/6)` → 0,5 |
| Kesir | `1/3+1/6` → S⇄D ile 1/2. Çok terimli pay ve paydayı paranteze alın. |
| Karmaşık sayı | `sqrt(-4)` → 2i. `abs(3+4i)` → 5. `arg`, `polar`, `conj`, `re`, `im` desteklenir. |
| Sayısal analiz | `integral(x^2;0;3)` → 9, `diff(x^3;2)` → 12, `sum(x^2;1;5)` → 55 |
| Bellek | M+, M−, MR ve MC bağımsız belleği yönetir. STO ile son değeri A, B, C, D, F, X, Y veya Z olarak kaydedin. |
| Geçmiş | ↑ ve ↓ ile çağırın. Yer imiyle saklayın. İfade satırı düzenlemeye, sonuç satırı sayıyı kullanmaya yarar. |
| Daha fazla işlev | 2ⁿᵈ ile ikincil tuşlara, f(x) ile aranabilir örneklere, ? ile kısayollara ulaşın. |
| Sunum | Mini mod, tam ekran ve tarayıcıda ayrı küçük pencere. Windows uygulamasında Üstte tut. |

### Mühendislik ve ders araçları

- Grafik, yakınlaştırma, imleçle nokta okuma, değer tablosu, Newton yöntemi ve sabit nokta iterasyonu.
- İkinci ve üçüncü derece denklemler, 2–4 bilinmeyenli doğrusal sistemler, 2×2 ile 4×4 arası kare matrisler, 2 ve 3 boyutlu vektörler.
- Betimleyici istatistik, yedi regresyon modeli ve normal dağılım. Veri serilerinde boşluk, yeni satır veya noktalı virgül kullanın.
- İşaretsiz 32 bit DEC, BIN, OCT, HEX ve mantık işlemleri. 15 birim kategorisi ve 40 matematiksel ve fiziksel sabit. Fiziksel değerlerde [NIST CODATA 2022](https://physics.nist.gov/cuu/Constants/Table/allascii.txt) ve [SI tanımları](https://www.nist.gov/si-redefinition/definitions-si-base-units) esas alınmıştır.
- Otomatik, FIX, SCI ve ENG gösterimi. Sonucun yanındaki kopyalama simgesi ekranda görünen biçimi kopyalar.

### Doğruluk ve sınırlar

Hesaplar IEEE 754 çift duyarlıklı sayılar kullanır. Kesirler, paydayı 100.000 ile sınırlayan sayısal bir yaklaşımla tanınır. Belirli integral ve türev gerçel sayılarla yaklaşık hesaplanır. Tekillik, hızlı salınım veya ölçek farkı sonuçları etkileyebilir. Grafik 641 nokta örnekler ve her süreksizliği saptayamayabilir. Newton yöntemi başlangıç değerine bağlıdır. Sembolik cebir, belirli bir cihazın tüm işlevleriyle bire bir eşdeğerlik veya sınav uygunluğu iddiası yoktur.

Girdiler 512 karakter, toplam ve çarpımlar 10.000 terim, tablolar 250 satır, iterasyon 50 adım ve istatistik serileri 1.000 değerle sınırlıdır. İç içe sayısal analiz işlemleri desteklenmez. Geçmişin son 100 satırı, yer imleri, bellek ve ayarlar tarayıcının yerel depolamasındadır. Dosya yolu veya tarayıcı profili değişirse kayıtlar görünmeyebilir. Depolama kapalıyken uygulama oturum boyunca çalışır.

## Derleme ve test

Node.js 24 veya 26 ve npm kullanın.

```sh
npm ci
npm run dev
```

Tek dosyalık dağıtım için `npm run build` çalıştırın. Çıktı `dist/index.html` dosyasıdır. İstediğiniz konuma `CalcPass.html` adıyla kopyalayabilirsiniz.

```sh
npm test
npm run verify
```

`verify` birim testlerini, TypeScript denetimini, dağıtımı ve Playwright kabul testini çalıştırır. Windows'ta standart konumdaki Edge kullanılır. Diğer ortamlarda önceden `npx playwright install chromium` çalıştırın veya `CALCPASS_BROWSER` ile tarayıcı yolunu belirtin.

Windows paketini üretmek ve gizli bir pencerede sınamak için derlemeden sonra PowerShell 7 ile aşağıdaki komutu çalıştırın.

```powershell
pwsh -File windows/build.ps1 -Test
```

İlk çalışmada betik WebView2 SDK paketini NuGet’ten indirir ve dosya özetini doğrular. `windows/out` içeriğini DLL’ler ve lisans dosyalarıyla birlikte dağıtın.

## Katkı ve lisans

Kod [MIT](LICENSE) lisanslıdır. [Marka kapsamı](BRAND.md) ayrıca açıklanmıştır. KUMPAS görselleri olmadan derleme bağımsız simge ile çalışır. Inter yazı tipi OFL 1.1 lisanslıdır. Çalışma zamanı bağımlılıklarının lisansları ve bildirimleri **Ayarlar → Açık kaynak lisansları** içinde gömülüdür.

[Çoklu ajan araştırması ve araç seçimi](specs/001-calcpass/research.md) ile [görev listesi](specs/001-calcpass/tasks.md) katkıda bulunacaklar içindir. Uygulama çalışırken yapay zekâ hizmeti kullanmaz.
