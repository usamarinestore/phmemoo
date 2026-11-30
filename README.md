# Sohbet (yazı + fotoğraf + sesli görüşme)

## Yerelde çalıştırma
    npm install
    npm start
Tarayıcıda http://localhost:3000 aç. İki sekmeyle deneyebilirsin.
(Mikrofon sadece localhost veya HTTPS'te çalışır.)

## Yayınlama (Render, ücretsiz katman)
1. Klasörü bir GitHub deposuna yükle.
2. render.com > New > Web Service > depoyu seç.
3. Build: `npm install` — Start: `npm start`
4. Verilen https adresi hazır. Kendi alan adını Render ayarlarından bağlayabilirsin.

Not: Ücretsiz katman boşta kalınca uyur, ilk açılış yavaş olur.

## Sesli arama bazı ağlarda bağlanmazsa (TURN)
Ortam değişkenleri ekle: TURN_URL (virgülle birden fazla olabilir), TURN_USER, TURN_PASS.
Ücretsiz katmanı olan bir TURN servisinden (Metered, Cloudflare vb.) alabilirsin.

## Sınırlar
- Mesajlar ve fotoğraflar sunucu belleğinde, odada son 50 mesaj tutulur; sunucu yeniden başlayınca silinir.
- Fotoğraflar gönderilmeden önce tarayıcıda 1280 px'e küçültülür.
- Sesli görüşme mesh yapıdadır (herkes herkese bağlanır): oda başına yaklaşık 4-6 kişiye kadar uygundur.
- Giriş/şifre yok; oda adını bilen herkes girebilir. Herkese açık yayınlayacaksan kullanıcı girişi, engelleme ve şikayet ekle.
