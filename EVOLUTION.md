# Évolution de SnapMe

Ce journal note ce qui a changé depuis le Hack Day, pourquoi, et ce qu'on a mesuré. Aucun chiffre n'est estimé : si une chose n'a pas été vérifiée, c'est écrit.

## Point de départ : la version du Hack Day

- Étiquette `hackday-2026`, commit `51f6700`.
- Prix **Best Open-Source AI Project**, Hacktoberfest Hack Day Libreville, 24 octobre 2026.
- Ce commit a été envoyé sur GitHub le 25 octobre à 19h08. L'auteur l'a choisi comme version de référence. Elle contient de petites retouches.

## En bref

| Sujet | Avant | Maintenant | Pourquoi |
|---|---|---|---|
| Licence | aucune | Apache 2.0 | Sans licence, personne n'a le droit de réutiliser le code |
| Photos par jour | 5 | 10 | 5 ne suffisent pas pour tester l'application |
| Limite d'utilisation | dans le navigateur seulement | aussi sur le serveur | N'importe qui pouvait épuiser la clé Google |
| Google surchargé | 1 nouvel essai immédiat | un modèle de secours prend le relais | 14 appels sur 33 ont échoué pendant la mesure |
| Tests automatiques | 0 | 26 | Vérifier qu'une correction ne casse rien |
| Mesures | 6 appels, sans données gardées | outil qui enregistre chaque essai | Pouvoir prouver les chiffres annoncés |

## 31 décembre 2026

### 1. La licence Apache 2.0

Le projet a gagné un prix open source, mais n'avait pas de licence. Apache 2.0 permet à tous d'utiliser, de modifier et même de vendre le code, à condition de garder le nom de l'auteur et de signaler les changements. Elle ajoute une protection sur les brevets que MIT n'a pas. Elle est gratuite.

### 2. L'outil de mesure

**Pourquoi.** On disait « 3 à 4 secondes » après 6 appels seulement, et on ne savait pas du tout si les réponses étaient justes.

**Comment.** `npm run mesure` appelle Gemma avec les vraies consignes de l'application et enregistre chaque essai dans `mesures/resultats/`, même les mauvais.

### 3. Première mesure : le vrai problème, ce sont les pannes

20 essais sur 7 photos, vers 0h50 à Libreville, depuis un PC, sans nouvel essai en cas d'erreur.

| Étape | Médiane | Pire cas | Essais réussis |
|---|---|---|---|
| Réduire la photo | 0,05 s | 0,06 s | 13 |
| Trouver le mot | 1,82 s | 3,21 s | 13 sur 20 |
| Écrire phrases et exercices | 5,50 s | 5,67 s | 6 sur 13 |
| Parcours complet | 7,47 s | 8,83 s | 6 sur 20 |

Ce qu'on apprend :

- **14 appels sur 33 ont échoué** avec l'erreur HTTP 503 : le service de Google répond qu'il est indisponible. Seuls 6 parcours sur 20 sont allés au bout.
- **La photo n'est pas le problème.** Elle passe d'environ 2,5 Mo à 20 Ko, en 0,05 s.
- **Le plus long, ce sont les phrases**, pas la reconnaissance. Leur premier caractère arrive en 1,22 s, mais l'écran attend la fin, à 5,50 s. Les afficher au fur et à mesure réduirait l'attente ressentie.
- Les 13 mots reçus étaient justes. Ce n'est **pas** un score d'exactitude : ce sont 6 objets faciles, vus plusieurs fois.

Limites : une seule série, une seule heure de la journée. Les temps ne comptent que les essais réussis, et ni Vercel ni le téléphone.

### 4. La limite côté serveur

**Le problème.** Le quota de photos est gardé dans le navigateur. Il suffisait de vider le navigateur, ou d'appeler l'API directement, pour le contourner. La route des phrases acceptait aussi n'importe quel texte : elle pouvait servir d'accès gratuit à Gemma, avec notre clé.

**Ce qui a changé.**

- Par adresse internet : 10 photos par minute et 100 par jour. Une classe ou un réseau mobile partage souvent une seule adresse, donc la limite reste large.
- Tous visiteurs confondus : 12 photos par minute.
- Les photos trop lourdes et les fichiers qui ne sont pas des photos sont refusés avant d'appeler Google.
- Quand Gemma trouve un mot, le serveur donne un jeton signé, valable une heure. Sans ce jeton, on ne peut pas demander de phrases.

**Vérifié** avec un faux Google : du texte libre, un jeton absent, un PDF et un fichier trop lourd ont tous été refusés, sans aucun appel à Google. Après 10 photos, les suivantes reçoivent « Réessaie dans une minute ».

**Limite de ce choix.** Les compteurs sont dans la mémoire du serveur. Si Vercel lance plusieurs serveurs, chacun compte de son côté, et tout repart de zéro au redémarrage. C'est un garde-fou, pas un compte exact. On a choisi cela pour ne rien ajouter : ni base de données, ni service, ni dépense. Une règle du pare-feu de Vercel peut le compléter.

### 5. Les nouveaux essais en cas de panne

Avant, l'application réessayait une seule fois, tout de suite, donc souvent pendant la même panne. Maintenant, elle attend environ 1 s, puis 3 s, et abandonne un appel bloqué après 20 s. Si le quota Google est épuisé, elle n'insiste pas.

**Mesuré sur le vrai Google**, 20 essais, vers 1h15 à Libreville, environ 25 minutes après la première série :

| | Sans nouveaux essais espacés | Avec |
|---|---|---|
| Parcours complets | 6 sur 20 (30 %) | 17 sur 20 (85 %) |
| Intervalle à 95 % | 15 à 52 % | 64 à 95 % |
| Mot, médiane | 1,82 s | 1,88 s |
| Mot, pire cas | 3,21 s | 8,03 s |
| Parcours complet, médiane | 7,47 s | 8,83 s |
| Parcours complet, pire cas | 8,83 s | 13,28 s |

Le résultat est nettement meilleur, mais les deux séries n'ont pas eu lieu au même moment : une partie du gain peut venir d'un service moins chargé. Le prix à payer est une attente plus longue quand il faut réessayer.

**Ça ne suffit pas.** 3 photos sur 20 échouent encore après trois tentatives, au bout d'environ 7 s. Insister davantage ferait surtout attendre plus. Selon la page des tarifs de Google, Gemma 4 n'a pas d'offre payante : payer ne réglerait pas ces pannes. La piste suivante est un modèle de secours.

### 6. La mise à jour de Next.js

`npm audit` signalait des failles de gravité modérée dans Next.js 16.4.3. Passage à la version 16.5.3, qui les corrige. Vérifié : les 21 tests, la compilation, l'ouverture des pages et les deux routes contre un faux Google. Pas vérifié : l'application sur un vrai téléphone.

D'autres alertes restent, certaines de gravité élevée, dans des composants installés avec la voix Kokoro (`sharp`, `tar`). `npm audit` ne propose pas de correctif pour `sharp`. Leur effet réel sur SnapMe n'a pas encore été étudié.

### 7. Les alertes de sécurité

`npm audit fix`, sans rien forcer : de 15 alertes à 4. Celles qui restent viennent de composants installés avec la voix Kokoro.

### 8. La refonte visuelle avec Snappy

**Pourquoi.** L'application marchait, mais elle utilisait des émojis et ne donnait pas de retour vivant. L'auteur a fourni une mascotte, Snappy, et une maquette de trois écrans.

**Ce qui a changé.**

- Accueil, Résultat et Carnet suivent la maquette, avec les couleurs d'origine.
- Snappy réagit : il accueille, réfléchit pendant l'analyse, fête un mot trouvé, une bonne réponse ou un temps débloqué, et encourage après une erreur. Ses mouvements s'arrêtent si l'appareil demande moins d'animations.
- Deux écrans annoncés par la barre de la maquette existent vraiment : Réviser (exercices tirés du carnet) et Progrès.
- Nouveaux : favoris, recherche dans le carnet, version ordinateur.
- L'application dit maintenant que la photo part chez Google.

**Choix et limites.**

- La maquette montrait des niveaux « 2/3 » qui n'existent pas dans l'application. Les cartes affichent à la place l'XP réel.
- Les petits textes orange sont plus foncés que sur la maquette, pour rester lisibles.
- La suppression d'un mot se fait dans sa fiche, plus directement sur la grille.
- Réviser ne donne pas d'XP, pour qu'on ne puisse pas en gagner en répétant le même exercice.

**Vérifié** dans un navigateur, sur écrans de 320, 390 et 1 280 pixels, avec un faux Google : photo, exercices, déblocage du passé, favoris, recherche, révision et suppression. **Pas vérifié** : un vrai téléphone, ni la voix Kokoro dans cette nouvelle version.

### 9. Snappy V2, en 3D

**Pourquoi.** Sur la première version, la bouche était à côté de l'œil et le visage se lisait mal. L'auteur a choisi une version centrée, puis fourni un modèle 3D avec 19 animations. L'œil se ferme comme le diaphragme d'un appareil photo.

**Choix technique.** Afficher le modèle en direct aurait demandé un moteur 3D et un fichier de 1,6 Mo, lourds pour un petit téléphone et un petit forfait. Les animations sont donc calculées une fois, à l'avance, et enregistrées en huit bandes d'images de 76 à 158 Ko, chargées au besoin. Si l'appareil est en mode économie de données ou demande moins d'animations, une image fixe de 10 à 15 Ko la remplace.

**Ajustements au rendu.** Bouche agrandie de 40 %, pour rester lisible en petit et se rapprocher du dessin choisi ; fond sombre ajouté derrière l'œil ; étoiles blanches rendues dorées, car invisibles sur fond clair.

**Nouveau.** Snappy s'endort quand le quota du jour est épuisé. L'icône de l'application est maintenant son visage à plat : un œil et un sourire.

**Limite.** On ne peut pas le faire tourner du doigt, et une nouvelle animation demande un nouveau rendu.

### 10. Comparaison de trois modèles

20 essais chacun, sans nouvel essai, sur les 7 mêmes photos, le 31 décembre.

| | Gemma 4 26B | Gemma 4 31B | Gemini 3.1 Flash-Lite |
|---|---|---|---|
| Mot, médiane | 1,82 s | 28,31 s | 1,25 s |
| Parcours complet, médiane | 7,47 s | 60,47 s | 2,49 s |
| Parcours complet, pire cas | 8,83 s | 73,06 s | 4,36 s |
| Parcours complets | 6 sur 20 | 7 sur 20 | 17 sur 20 |
| Cause des échecs | surcharge (503) | surcharge, délais | quota par minute (429) |
| Mots justes | 13 sur 13 | 13 sur 13 | 18 sur 18 |
| Modèle ouvert | oui | oui | non |
| Prix pour 1 000 photos | gratuit seulement | gratuit seulement | environ 0,77 $ en offre payante |

Prix calculé avec les jetons mesurés (1 441 + 198 en entrée, 27 + 209 en sortie) et les tarifs publiés par Google : 0,25 $ et 1,50 $ par million de jetons.

**Conclusion.** Le modèle 31B est écarté : aussi fragile et beaucoup plus lent. Flash-Lite est le meilleur candidat comme secours, mais il n'est pas ouvert. Décision à prendre par l'auteur.

**Limite.** Les séries n'ont pas eu lieu à la même heure, et 7 photos faciles ne départagent pas l'exactitude.

### 11. Le modèle de secours

**Décision de l'auteur.** Gemma reste le premier choix, car il est ouvert. Gemini 3.1 Flash-Lite n'intervient que si Gemma échoue.

**Comment.** Gemma, puis tout de suite Flash-Lite si Gemma est en panne, sans quota, illisible ou muet pendant 12 s, puis un dernier essai avec Gemma après 1,5 s. Cela remplace les nouveaux essais de la partie 5 : passer au secours évite d'attendre une panne.

**Le prix de ce choix.** SnapMe n'est plus entièrement sur modèles ouverts. Le README le dit, et l'écran indique quel modèle a reconnu la photo.

**Pas encore mesuré** sur le vrai Google : `npm run mesure:app` donnera le nouveau taux de réussite et le nombre d'appels au secours.

### 12. Snappy en dessin animé

**Pourquoi.** L'auteur trouvait la surface 3D trop lisse, comme du plastique, et les contours peu nets. Il voulait un trait noir autour de chaque forme, comme dans un dessin animé.

**Comment.** Le modèle et les animations ne changent pas, seul le rendu change : trois tons francs au lieu d'un dégradé, puis un trait d'encre calculé autour de chaque pièce (corps, viseur, œil, pieds, étoiles). Le trait est plus épais à l'extérieur.

**Netteté.** Les images passent de 300 à 400 pixels, et de 10-15 à 13-24 images par seconde, car Snappy paraissait flou sur grand écran. Le poids total passe d'environ 1 à 1,8 Mo, toujours chargé au besoin.

Au passage, les messages d'erreur de l'API sont maintenant en français.

### 13. L'application mesurée avec le modèle de secours

Mesure du 31 décembre 2026 vers 12 h, sur le PC de l'auteur, avec les 7 photos de rodage et 20 essais (`npm run mesure:app`).

| | Gemma seul, sans nouvel essai | Application avec secours |
|---|---|---|
| Parcours complets | 6 sur 20 | 20 sur 20 |
| Mot affiché, médiane / pire cas | 1,82 / 3,21 s | 2,00 / 7,17 s |
| Tout, médiane / pire cas | 7,47 / 8,83 s | 8,08 / 15,48 s |
| Mots justes | 13 sur 13 | 20 sur 20 |

Le secours a répondu 11 fois sur 40 (6 mots, 5 séries de phrases).

**Ce que ça montre.** L'application ne s'est plus arrêtée pendant cette série. La lenteur vient surtout des phrases écrites par Gemma.

**Limites.** Les deux séries n'ont pas eu lieu à la même heure. Vingt essais sans échec ne prouvent pas zéro panne : le vrai taux de réussite se situe entre 84 et 100 % (intervalle de Wilson à 95 %). Ce sont 7 photos répétées et des objets faciles : l'exactitude reste à mesurer sur 50 objets. Le passage par Vercel et le téléphone ne sont pas compris.

### 14. Moins d'orange

**Pourquoi.** L'auteur trouvait l'écran trop orange. Snappy et le bouton principal ne ressortaient plus.

**Comment.** L'orange est réservé à Snappy, aux boutons principaux et à quelques petits signes (logo, cœur des favoris). Un bleu-vert foncé (#0F4C5C) sert aux liens, aux icônes, aux choix actifs et aux barres. Les cartes passent en crème neutre.

**Lisibilité.** Le blanc sur orange n'avait qu'un contraste de 2,8, sous le minimum de 4,5 recommandé. Le texte des boutons est maintenant à l'encre foncée : 6,0. ChatGPT, consulté par l'auteur, avait signalé ce défaut.

### 15. L'attente, le partage et la recherche

**L'écran d'attente.** L'auteur le trouvait vide. La photo est maintenant dans un viseur, Snappy saute quand on le touche, et trois étapes montrent où on en est. Après 3 secondes, l'application demande un mot déjà dans le carnet : l'attente sert à réviser. La barre va et vient, car la durée est inconnue : pas de faux pourcentage.

**Partage et recherche.** L'image affichée quand on partage le lien montre le nouveau Snappy. `robots.txt` et `sitemap.xml` aident Google à trouver le site. Le nom complet de l'application installée devient « Snap Me - anglais en photo ».

**Limite.** Une autre application s'appelle déjà SnapMe sur l'App Store (photos par IA). Le nom seul sera difficile à trouver.

### 16. Les sons

**Quoi.** Sept sons préparés par l'auteur avec ChatGPT, 73 Ko en tout : bouton important, photo prise, début de recherche, mot trouvé, bonne réponse, erreur douce, temps débloqué.

**Règles.** Un seul son à la fois. Jamais pendant que la voix anglaise parle. Rien avant le premier geste, rien en boucle. Un son en retard de plus de 0,4 s est abandonné. Un réglage les coupe, dans Progrès.

**Écarté.** Le son de sommeil : il ne contient qu'un clic d'environ 40 millièmes de seconde, qui n'évoque pas le sommeil.

**À valider.** Le ressenti et le volume : Claude ne peut pas écouter, il a seulement vérifié que chaque son part au bon moment.

## Ce qui reste à faire

- [ ] Refaire les mesures à une autre heure, en journée
- [ ] Photographier les 50 objets et mesurer l'exactitude
- [ ] Afficher les phrases au fur et à mesure, garder les réponses en cache
- [ ] Essayer la refonte sur un vrai téléphone, voix comprise
- [ ] Refaire les captures du README
- [ ] Essai avec 3 à 5 adultes
- [ ] Déclarer le site dans Google Search Console
- [ ] Plus tard : application Android, puis iPhone

## Qui a fait quoi

- **Louis-Gériel Ngabi** : l'idée, le produit, le choix de la licence, de la version de référence et du quota, la mascotte et la maquette (préparées avec ChatGPT), et les mesures lancées sur son PC.
- **Claude (Anthropic)** : l'écriture du code et des tests de cette étape, l'analyse des mesures et la rédaction de ce journal, à sa demande.
