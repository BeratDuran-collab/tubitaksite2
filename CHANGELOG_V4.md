# Spektral Nabız V4 – Zeta geri yükleme ve düzeltmeler

## Zeta komut algılama
- Sürekli konuşma tanıma döngüsü, kullanıcı tarafından çalışan sürüm olarak belirtilen V2 ZIP'indeki uygulamaya geri alındı.
- Ses algılama olayları, Türkçe alternatif metinler, komut gönderme ve iki alkışla başlatma davranışı V2 ile aynı akışta tutuldu.
- Zeta yanıt sesini çalmak için V3'te eklenen kalıcı `zeta_player` bileşeni korundu; böylece Tony Stark MP3'ünün Streamlit yeniden çalıştırmalarında kesilmemesi amaçlandı.

## Dalga animasyonları
- Sağ ve sol dalga çizgileri kompakt görünümde de görünür yapıldı.
- Dalgaların genişliği artırıldı; mikrofon giriş seviyesi ve Zeta'nın konuşma olayıyla genlik/parlaklık tepkisi korunuyor.
- Küçük ekranlarda taşma olmaması için dalga boyutu ayrıca ayarlandı.

## ElevenLabs
- V2'nin doğrudan `ELEVENLABS_API_KEY` ve `ELEVENLABS_VOICE_ID` Secrets okuma biçimi tekrar destekleniyor.
- Alternatif anahtar isimleri ve `[elevenlabs]` iç içe TOML yapısı da destekleniyor.
- Cache Voice ID, model, metin ve API anahtarının parmak iziyle ayrıştırılıyor; ham API anahtarı cache anahtarına eklenmiyor.
- MP3 yanıtı `audio/*` Content-Type veya MP3 imzasıyla doğrulanıyor; `application/octet-stream` biçimindeki geçerli MP3 gereksiz yere reddedilmiyor.

## Giriş ekranı
- Üçüncü sekmenin görünen adı yalnızca **Admin**.
- Sekme içindeki gönderme düğmesi **Giriş yap** olarak adlandırıldı; "Admin olarak giriş yap/oturum aç" ifadesi sekme veya düğme metninde kullanılmıyor.
- V3'teki Firebase doğrulaması, ADMIN_EMAILS izin listesi ve admin rol kontrolü korundu.

## Testler
- `bash tests/run_all.sh` başarıyla çalıştırıldı.
- Zeta bileşeni ve kalıcı ses oynatıcısının JavaScript sözdizimi `node --check` ile doğrulandı.
- Tony Stark MP3 dosyası `ffprobe` ile kontrol edildi (22.02 saniye).
- Canlı Chrome mikrofonu, Streamlit Cloud oturumu ve gerçek ElevenLabs hesabı bu çalışma ortamında uçtan uca test edilemez; canlı test için dağıtım sonrası gerçek izinler ve Secrets gerekir.
