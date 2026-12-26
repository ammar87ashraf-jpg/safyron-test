# Liaison entre le chat et WhatsApp

Quand le chat n'a pas de réponse sûre, il appelle un spécialiste. La question arrive sur WhatsApp. La réponse écrite dans WhatsApp s'affiche dans le chat. Le numéro du spécialiste reste secret : le site ne le contient jamais.

## Ce qu'il faut

1. Un compte Cloudflare (l'offre gratuite suffit pour commencer : 100 000 requêtes par jour).
2. Un compte Meta Business et une application Meta avec WhatsApp.
3. Un numéro d'envoi pour l'application, différent du numéro personnel du spécialiste. Meta fournit un numéro de test pour les essais.

## Installation

1. Dans l'application Meta, page WhatsApp > Configuration de l'API : noter l'identifiant du numéro (`PHONE_NUMBER_ID`) et ajouter le numéro du spécialiste comme destinataire de test.
2. Créer un utilisateur système dans les paramètres Meta Business et générer un jeton permanent avec l'autorisation `whatsapp_business_messaging`. Le jeton temporaire de la page expire vite.
3. Dans `wrangler.jsonc`, vérifier `ORIGINS` (adresses du site).
4. Dans ce dossier :

   ```
   npx wrangler login
   npx wrangler deploy
   npx wrangler secret put SPECIALIST       # numéro du spécialiste avec indicatif, chiffres seulement
   npx wrangler secret put PHONE_NUMBER_ID  # identifiant du numéro d'envoi
   npx wrangler secret put WHATSAPP_TOKEN   # jeton permanent
   npx wrangler secret put APP_SECRET       # clé secrète de l'application Meta
   npx wrangler secret put VERIFY_TOKEN     # un mot de passe au choix
   ```

5. Dans l'application Meta, page Webhooks : adresse `https://<adresse du worker>/whatsapp`, même `VERIFY_TOKEN`, puis s'abonner au champ `messages`.
   L'application Meta doit être publiée : en mode développement, les vrais messages peuvent ne pas arriver.
   La page d'accueil du worker montre ce qui est rempli et ce qui manque, sans afficher les valeurs.
6. Construire le site avec `SAFYRON_RELAY_URL=https://<adresse du worker>`.

## Règle des 24 heures

WhatsApp accepte un message libre seulement si le spécialiste a écrit au numéro de l'application pendant les dernières 24 heures. Pour recevoir les questions à tout moment, faire approuver par Meta un modèle de message avec deux valeurs, par exemple « Question du site {{1}} : {{2}} », puis mettre son nom dans `TEMPLATE`. Sans modèle, le spécialiste envoie un message au numéro de l'application chaque jour.

## Ce que voit le visiteur

- L'expert dit qu'il appelle un spécialiste. Quand la réponse arrive, il sort et le personnage du spécialiste entre pour la donner.
- Après 30 secondes sans réponse, l'expert demande un numéro ou un e-mail. Il arrive sur WhatsApp avec le signe ☎. Pour changer ce délai : `PATIENCE`, dans `chat.js`.

## Répondre

- Glisser sur le message du visiteur pour le citer, puis écrire.
- Ou commencer par son numéro : `#12 Bonjour…`.
- S'il y a un seul visiteur, écrire directement.

Les questions et les réponses sont effacées après un jour. Un visiteur peut envoyer 6 messages par minute, et le relais 200 par jour (`DAILY_LIMIT`).
