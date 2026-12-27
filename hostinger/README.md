# Boutique 2F3D

Le répertoire hostinger contient les fichiers statiques de la boutique. Le déploiement Vercel ne les publie pas sur 2f3d.ca. Le paquet Hostinger est préparé à part avec les liens du site, les styles, la bannière et la configuration publique.

## Administration

La page /boutique et l’API privée /api/boutique utilisent le compte existant et un cookie supplémentaire de 8 heures émis à la connexion. Seul le propriétaire est autorisé par défaut. SHOP_EDITORS accepte une liste de comptes séparés par des virgules. Se reconnecter après activation.

La migration ajoute une table de produits. L’API de données accepte les lectures publiques des fiches publiées. Elle filtre les brouillons et réserve les modifications au serveur. Les clients, les devis et les commandes restent dans leurs tables actuelles. Ne jamais placer SHOP_WRITE_SECRET dans un fichier destiné au navigateur. Le serveur utilise une valeur aléatoire de 32 octets encodés en hexadécimal. La table privée credentials conserve uniquement son empreinte SHA-256 hexadécimale calculée sur la chaîne UTF-8 exacte. La migration seule ne provisionne aucune clé.

## Parcours client

Le navigateur utilise le client public du site via catalogue-public.js (window.cataloguePublic avec url et anon). Le panier est limité par les quantités affichées. Il ne réserve aucun stock. Les prix affichés sont indicatifs. Vérifier les quantités, le tarif et la livraison avant de confirmer tout devis. Le bouton transmet le panier au formulaire existant dans le même onglet. Le site ne débite aucun paiement et ne génère aucune instruction de virement automatique.

## Contrôles de mise en service

- Valider les photos, les droits commerciaux, les variantes, les prix et le stock.
- Sur un environnement de test indépendant, vérifier la création, la modification et le retrait de la boutique. En mode stock seulement, une quantité de zéro affiche Épuisé.
- Vérifier le panier sur mobile, sa transmission au devis, le refus des témoins, le suivi et la déconnexion.
- En cas de retour arrière, restaurer les fichiers Hostinger et le déploiement Vercel précédent. Conserver la table catalogue pour préserver les fiches.

## Livraison et disponibilité

Appliquer la migration 202612270002 après celle du catalogue. Les réglages publics contiennent uniquement la ville et les tarifs par zone. Laisser la ville vide désactive le ramassage. Les zones canadiennes acceptent un code complet, ses trois premiers caractères, sa première lettre ou * par ordre de priorité. Les tarifs sont fixes par panier en cents canadiens. Sans correspondance, 2F3D confirme les frais par courriel. Aucun tarif de transporteur en direct.

Le stock est partagé entre les couleurs. En mode mixte, la partie qui dépasse le stock est fabriquée sur demande. La boutique prévoit un paiement complet par Interac après confirmation. Les devis sur mesure gardent leur dépôt de 50 %. Le formulaire envoie une demande par courriel, sans créer de commande payée ni décrémenter les quantités.
