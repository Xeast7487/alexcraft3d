# Boutique 2F3D

Le répertoire hostinger contient les fichiers statiques de la boutique. Le déploiement Vercel ne les publie pas sur 2f3d.ca. Le paquet Hostinger est préparé à part avec les liens du site, les styles, la bannière et la configuration publique.

## Administration

La page /boutique et l’API privée /api/boutique utilisent le compte existant et un cookie supplémentaire de 8 heures émis à la connexion. Seul le propriétaire est autorisé par défaut. SHOP_EDITORS accepte une liste de comptes séparés par des virgules. Se reconnecter après activation.

La migration ajoute une table de produits. L’API de données accepte les lectures publiques des fiches publiées. Elle filtre les brouillons et réserve les modifications au serveur. Les clients, les devis et les commandes restent dans leurs tables actuelles. Ne jamais placer SHOP_WRITE_SECRET dans un fichier destiné au navigateur. Le serveur utilise une valeur aléatoire de 32 octets encodés en hexadécimal. La table privée credentials conserve uniquement son empreinte SHA-256 hexadécimale calculée sur la chaîne UTF-8 exacte. La migration seule ne provisionne aucune clé.

## Parcours client

Le navigateur utilise le client public du site via catalogue-public.js (window.cataloguePublic avec url et anon). Le panier seul ne réserve aucun stock. Les prix affichés sont indicatifs. Vérifier les quantités, le tarif et la livraison avant de confirmer tout devis. La boutique utilise son propre formulaire sur commandes.html#panier. Le site ne débite aucun paiement et ne génère aucune instruction de virement automatique.

## Contrôles de mise en service

- Valider les photos, les droits commerciaux, les variantes, les prix et le stock.
- Sur un environnement de test indépendant, vérifier la création, la modification et le retrait de la boutique. En mode stock seulement, une quantité de zéro affiche Épuisé.
- Vérifier le panier sur mobile, sa transmission au devis, le refus des témoins, le suivi et la déconnexion.
- En cas de retour arrière, restaurer les fichiers Hostinger et le déploiement Vercel précédent. Conserver la table catalogue pour préserver les fiches.

## Livraison et disponibilité

Appliquer la migration 202612270002 après celle du catalogue. Les réglages publics contiennent uniquement la ville et les tarifs par zone. Laisser la ville vide désactive le ramassage. Les zones canadiennes acceptent un code complet, ses trois premiers caractères, sa première lettre ou * par ordre de priorité. Les tarifs sont fixes par panier en cents canadiens. Sans correspondance, 2F3D confirme les frais par courriel. Aucun tarif de transporteur en direct.

Le stock est partagé entre les couleurs. En mode mixte, la partie qui dépasse le stock est fabriquée sur demande. La boutique prévoit un paiement complet par Interac après confirmation. Les devis sur mesure gardent leur dépôt de 50 %. Le paiement reste manuel. Les commandes sont enregistrées avant paiement.

## Commandes boutique

Appliquer 202612270003 après les deux premières migrations. Le serveur Vercel utilise le secret boutique existant. Les commandes apparaissent sous Commandes, dans une section privée réservée aux gestionnaires de la boutique. Le bouton Actualiser recharge les 50 plus récentes. Les courriels de confirmation, les adresses complètes d’expédition et les paiements se traitent manuellement. La référence boutique est distincte du code de suivi des projets sur mesure.

La route POST /api/checkout valide les champs, puis la transaction verrouille les produits par identifiant et vérifie les prix, couleurs, modes, quantités et frais. Le stock est déduit à la réception, même avant paiement. Une nouvelle tentative identique retourne la même référence. L’annulation restitue seulement le stock prélevé. Une livraison est définitive. Une annulation incompatible avec un stock devenu indéfini, une capacité dépassée ou un passage à la fabrication seule échoue sans modification. Corriger la fiche puis réessayer.

Sur Hostinger, ajouter https://admin.2f3d.ca/api/checkout à connect-src dans la politique de sécurité existante. Conserver les autres directives. Déployer le panneau avant le site. Ne publier un article qu’une fois le parcours validé. Tester les transactions hors production avec node tests/orders.cjs et @electric-sql/pglite accessible dans NODE_PATH.

## Suivi et assistant

Le fichier suivi.js contient le bloc à intégrer dans app.js sur la page de commandes. Le suivi utilise la fonction ac3d_tracking avec le code complet transmis par POST. Garder le numéro de version du script dans commandes.html.

Le script assistant-3d.js fournit les réponses fréquentes sans clé. Ajouter https://admin.2f3d.ca/api/chat à connect-src. Le propriétaire peut activer la sélection de réponses par Claude dans Assistant 3D. La clé est chiffrée et dépend de SHOP_WRITE_SECRET. La réenregistrer en cas de rotation du secret. Les messages ne sont pas stockés en base. Les compteurs journaliers comptent les tentatives admises, y compris en cas d’erreur du fournisseur.
