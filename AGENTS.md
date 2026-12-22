# CalcPass geliştirme notları

Özellik kapsamı ve kabul örnekleri `specs/001-calcpass` altında. Codex ile paralel çalışma için görevlere ayrı dosya sahiplikleri verin. Ortak sözleşmeleri önce `src/types.ts` içinde netleştirin.

- Hesap motoru ve matematik yazımı için `src/engine*.ts`, `src/notation.ts` ve karşılık gelen testleri birlikte değerlendirin.
- Grafik ve sayısal yöntemler `src/Lab.tsx` ile `src/labMath.ts` içinde aynı doğrulanmış ifade motorunu kullanır.
- Mühendislik görünümleri `src/Tools.tsx` içindedir. Formüller `src/toolMath.ts` ile bağımsız sınanır.
- Klavye, bellek, tarayıcı kaydı, erişilebilirlik ve masaüstü bağlantısını entegrasyon sırasında birlikte kontrol edin.
- Sayısal değişiklik için bilinen bir sonuç ve hata durumu ekleyin. `npm run verify` gerçek yerel HTML'yi çevrimdışı açar. Windows paketinde `pwsh -File windows/build.ps1 -Test` ana pencereyi de sınar.
- Dağıtımda marka dosyalarının kapsamı için BRAND.md dosyasına bakın. Uygulama harici hizmet veya API anahtarı gerektirmez.
