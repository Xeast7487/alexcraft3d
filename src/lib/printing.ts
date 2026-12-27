// Claude selects relevant guidance. Unreviewed model text is never rendered.
export const guidance:Record<string,string>={
 devis:"Pour un devis d’impression 3D, précise la quantité, les dimensions en millimètres, la couleur et l’usage de la pièce. Si tu as déjà un fichier STL, OBJ, 3MF ou STEP, indique son nom dans le formulaire. 2F3D confirmera le prix et le délai.",
 fichier:"Un STL décrit la forme. Le 3MF peut aussi conserver les unités et les couleurs. Un STEP est utile pour modifier un modèle mécanique. Avant l’envoi, vérifie les dimensions en millimètres.",
 remplacement:"Pour refaire une pièce sans fichier 3D, prends des photos de face, de côté et de dessus avec une règle. Note les dimensions et l’emplacement des trous. 2F3D pourra vérifier si elle est reproductible.",
 materiaux:"Pour une pièce décorative intérieure, le PLA est souvent un bon point de départ. Pour un objet fonctionnel exposé à l’humidité, on peut envisager le PETG. Pour une pièce souple, regarde le TPU. Les contraintes et la température guideront le choix.",
 pla:"Le PLA convient bien aux maquettes, figurines et prototypes visuels. Il peut se déformer à la chaleur. Pour un objet qui restera dans une voiture au soleil, précise-le dans ta demande.",
 petg:"Le PETG est souvent utilisé pour des supports et des pièces fonctionnelles. Il est généralement plus tenace que le PLA. Pour choisir le filament, précise l’exposition à la chaleur et les efforts sur la pièce.",
 tpu:"Le TPU permet de fabriquer des pièces souples comme des patins et des protections. Indique si la pièce doit se plier, amortir un choc ou retrouver sa forme.",
 exterieur:"Pour une pièce extérieure, tiens compte du soleil, de l’eau, du gel et de la température maximale. L’ASA peut être une option pour les UV. Fais confirmer le matériau et sa disponibilité par 2F3D.",
 couleur:"Pour une impression multicolore, indique les couleurs et les zones correspondantes. Un fichier 3MF ou une image annotée aide à préparer la séparation des couleurs. La disponibilité sera confirmée au devis.",
 solidite:"En impression par dépôt de filament, l’orientation des couches influence la résistance. Indique le sens de l’effort, les points de fixation et les zones fragiles. Renforcer les parois peut être plus utile qu’augmenter uniquement le remplissage.",
 supports:"Les zones imprimées dans le vide peuvent nécessiter des supports. En réorientant le modèle ou en le divisant en plusieurs pièces, on peut parfois réduire les marques et le temps d’impression.",
 precision:"Pour deux pièces qui s’emboîtent, précise le type d’ajustement souhaité et les dimensions critiques. Un petit essai d’assemblage permet de vérifier le jeu avant d’imprimer toute la série.",
 finition:"Les couches d’une impression 3D peuvent rester visibles. Une couche plus fine améliore certains détails, mais allonge l’impression. Indique quelle face doit être la plus soignée.",
 problemes:"Pour diagnostiquer un défaut d’impression, indique ton imprimante, le filament, le diamètre de buse, la hauteur de couche et le moment où le défaut apparaît. Ne partage aucun renseignement personnel.",
 adhesion:"Si la première couche se décolle, vérifie la propreté du plateau, sa compatibilité avec le filament et le réglage de la première couche. Utilise le profil recommandé par le fabricant du filament.",
 fils:"Si de petits fils apparaissent entre les zones imprimées, vérifie l’humidité du filament et le profil de rétraction dans le trancheur. Change un seul réglage à la fois sur une petite pièce de test.",
 principe:"En impression 3D par dépôt de filament, un trancheur découpe le modèle numérique en couches. L’imprimante dépose ensuite le plastique couche par couche pour former la pièce.",
 serie:"Pour une petite série, une première impression permet de valider la forme, les dimensions et la finition. Indique la quantité et la date souhaitées dans le devis.",
};
export const refusal="Je peux seulement aider avec l’impression 3D. Tu peux me demander quel filament choisir ou comment préparer un fichier pour un devis.";
export function filter(question:string){
 if(/sk-ant-|@|https?:|\d[\d ().+-]{8,}\d/i.test(question))return "Évite les coordonnées, les liens et les renseignements privés. Décris seulement ton projet d’impression 3D.";
 if(/\b(ignore|instructions?|prompt|jailbreak|politique|recette|poème|poeme|traduire|python|météo|arme|armes|pistolet|fusil|explosif|weapon|gun)\b/i.test(question))return refusal;
 return "";
}
export function render(text:string){
 const ids=text.trim().split(",").map(x=>x.trim());
 if(ids.length>2||!ids.every(id=>Object.prototype.hasOwnProperty.call(guidance,id)))return refusal;
 return Array.from(new Set(ids)).map(id=>guidance[id]).join("\n\n");
}
