# CalcPass • Araştırma ve teknik kararlar

## Araç seçimi

Bu proje için öncelikler Windows üzerinde çalışan çoklu ajanlar, birbiriyle çakışmayan görevler, hesap doğruluğunu izleyebileceğimiz kabul testleri ve doğrudan indirilebilen bir uygulamaydı.

| Seçenek | Değerlendirme |
| --- | --- |
| [OpenAI Codex](https://github.com/openai/codex) ve [GitHub Spec Kit](https://github.com/github/spec-kit) | Seçilen düzen. Codex bu ortamda ekipleri çalıştırdı. Spec Kit’in Codex entegrasyonu gereksinim, plan ve görevleri aynı klasörde tuttu. |
| [Superpowers](https://github.com/obra/superpowers) | Alt ajanlarla geliştirme, test ve inceleme için uygun. Bu projede ajan yürütmeyi Codex sağladığı için ikinci bir iş akışı eklenmedi. |
| [OpenSpec](https://github.com/Fission-AI/OpenSpec) | Değişiklik önerileri ve arşivleri için uygun. İlk sürümde bütün uygulama tek özellik planıyla yönetildi. |

Seçim bu görevin koşullarına özgüdür. Çalışma hızı veya model başarımı için karşılaştırmalı bir deney yapılmadı. [Codex alt ajan belgeleri](https://developers.openai.com/codex/subagents/) görev ayrımını açıklıyor.

## On araştırma başlığı

| No | Araştırma | Sonuç |
| --- | --- | --- |
| 1 | Kodlama ve planlama | Codex ile Spec Kit 1.5.1 ve PowerShell entegrasyonu çalıştırıldı. |
| 2 | [Matematik motoru](https://github.com/josdejong/mathjs) | math.js sözdizimi ağacı ve izinli işlemler. [İfade değerlendirme ilkeleri](https://mathjs.org/docs/expressions/security.html) uyarınca sonlu işlem bütçesi ve ayrı işçi. |
| 3 | Görsel kimlik | KUMPAS 3B paleti, değiştirilebilir karakterler, Inter ve bağımsız çizgisel simge. |
| 4 | [Bilimsel kapsam](https://support.casio.com/global/en/calc/manual/fx-570ESPLUS_991ESPLUS_en/) | Fonksiyon aileleri ve öğretimdeki ihtiyaçlar dikkate alındı. Arayüz ve kod özgün. |
| 5 | [Tek dosyalık dağıtım](https://github.com/richardtallent/vite-plugin-singlefile) | Çevrimdışı HTML, gömülü işçi ve isteğe bağlı Windows ana penceresi. |
| 6 | [Newton yöntemi](https://web.stanford.edu/class/math114/decks/rootfinding/newtons_method2.html) | Başlangıç, değişim, kalan, döngü ve sınır kontrolleri. |
| 7 | [Klavye erişimi](https://www.w3.org/WAI/WCAG22/Understanding/keyboard.html) | Enter, yön tuşları, odak, Türkçe ondalık ve parametre ayrımı. |
| 8 | [Fonksiyon grafiği](https://developer.mozilla.org/en-US/docs/Web/SVG/Reference/Attribute/viewBox) | SVG çizimi, tanımsız noktalarda kesinti, klavye imleci, aynı fonksiyonun değer tablosu. |
| 9 | [Test vektörleri](https://mathjs.org/docs/reference/functions/std.html) | İşlem önceliği, trigonometrik kutuplar, örneklem ve anakütle ayrımı, dönüşümler. |
| 10 | [MIT lisansı](https://opensource.org/license/mit) | Kodun lisansı, markanın kapsamı ve dağıtılan bağımlılık bildirimleri ayrıldı. |

## Uygulama ve inceleme

`specify init`, `create-new-feature`, `setup-plan`, `setup-tasks` ve `check-prerequisites` adımlarından sonra hesap motoru, laboratuvar, mühendislik araçları ve arayüz paralel geliştirildi. Matematik yazımı ve Windows ana penceresi ayrı görevlerdi. Bağımsız kabul testi ve inceleme sırasında yerel işçi biçimi, örtük çarpma, sekmeler arası kayıt, hızlı klavye girişi ve periyodik integraller düzeltildi.

Kamuya açık kaynak paketinde araçların yerel ayarları yoktur. `pwsh -File scripts/harness.ps1` temiz bir kopyada aynı geliştirme düzenini oluşturur. Derleme ve kullanım için bu adım gerekmez.
