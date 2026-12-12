# Rapport technique et algorithmique de ReLab

Le livrable est [ReLab-rapport.pdf](ReLab-rapport.pdf). La couverture, le sommaire, les listes, l’annexe et la bibliographie sont compris dans la limite de vingt pages.

## Sources

- `main.tex` contient la couverture, la mise en page et l’assemblage.
- `chapters/` sépare le fonctionnement et les algorithmes de la conception technique et de la validation.
- `figures/` contient huit figures vectorielles TikZ et leurs huit sources Mermaid correspondantes. La compilation PDF utilise les figures TikZ.
- `references.bib` contient les références du projet et les sources externes.
- `appendices/` indique où figurent les éléments de recette et les décisions ouvertes.

## Compilation sous Windows

Lancer les commandes depuis `report/`. Adapter le chemin si MiKTeX est installé ailleurs. Les passes `pdfLaTeX` désactivent l’installation automatique des paquets et l’exécution de commandes externes.

```powershell
$bin = Join-Path $env:LOCALAPPDATA 'Programs/MiKTeX/miktex/bin/x64'
New-Item -ItemType Directory -Path .build -Force | Out-Null
$latex = Join-Path $bin 'pdflatex.exe'
$opts = @('--disable-installer', '--disable-write18', '-interaction=nonstopmode',
          '-halt-on-error', '-file-line-error', '-output-directory=.build')
& $latex @opts main.tex
```

Si la première passe crée `.build/main.bcf`, utiliser Biber. Sinon, utiliser BibTeX.

```powershell
# Mode BibLaTeX/Biber
& (Join-Path $bin 'biber.exe') --input-directory .build --output-directory .build main

# Mode BibTeX
& (Join-Path $bin 'bibtex.exe') '.build/main'
```

Exécuter un seul des deux moteurs bibliographiques, puis terminer par les deux passes suivantes.

```powershell
& $latex @opts main.tex
& $latex @opts main.tex
Copy-Item -LiteralPath '.build/main.pdf' -Destination 'ReLab-rapport.pdf'
```

Le PDF livré a été compilé avec pdfLaTeX et BibTeX. Ce mode utilise la même base de références et conserve les liens. La configuration BibLaTeX/Biber est prévue dans `main.tex`, mais le paquet `logreq.sty` requis par BibLaTeX manque sur la machine auditée et le test de Biber n’a pas abouti dans le délai imparti. Aucun outil ni paquet n’a été ajouté.

Après modification, vérifier le nombre de pages, les éventuelles références non résolues et le rendu des figures. Les fichiers intermédiaires restent dans `.build/`.
