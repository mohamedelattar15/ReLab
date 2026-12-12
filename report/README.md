# Rapport technique et algorithmique de ReLab

Le livrable est [ReLab-rapport-enrichi.pdf](ReLab-rapport-enrichi.pdf). La couverture, le sommaire, les listes, l’annexe et la bibliographie sont compris dans la limite de vingt pages.

## Sources

- `main.tex` contient la couverture, la mise en page et l’assemblage.
- `chapters/` sépare le fonctionnement et les algorithmes de la conception technique et de la validation.
- `figures/` contient huit figures vectorielles TikZ et leurs huit sources Mermaid correspondantes. La compilation PDF utilise les figures TikZ.
- `references.bib` contient les références du projet et les sources externes.
- `appendices/` indique où figurent les éléments de recette et les décisions ouvertes.

## Compilation sous Windows

Lancer les commandes depuis `report/`. La compilation se fait sur une copie des sources dans `.build/` pour isoler les fichiers auxiliaires de chaque moteur bibliographique. Adapter le chemin si MiKTeX est installé ailleurs.

```powershell
$miktex = Join-Path $env:LOCALAPPDATA 'Programs/MiKTeX'
$bin = Join-Path $miktex 'miktex/bin/x64'
$build = Join-Path (Get-Location).Path ('.build/compile-' + (Get-Date -Format 'yyyyMMdd-HHmmss'))
New-Item -ItemType Directory -Path $build -Force | Out-Null
Copy-Item -LiteralPath 'main.tex','references.bib','chapters','figures' -Destination $build -Recurse
Push-Location -LiteralPath $build
$latex = Join-Path $bin 'pdflatex.exe'
$opts = @('--disable-installer', '--disable-write18', '-interaction=nonstopmode',
          '-halt-on-error', '-file-line-error')
& $latex @opts main.tex
```

Si la première passe crée `main.bcf`, utiliser Biber. Sinon, utiliser BibTeX.

```powershell
# Mode BibLaTeX/Biber
& (Join-Path $miktex 'executables/windows-x64/biber/biber.exe') main

# Mode BibTeX
& (Join-Path $bin 'bibtex.exe') main
```

Exécuter un seul des deux moteurs bibliographiques, puis terminer par les deux passes suivantes.

```powershell
& $latex @opts main.tex
& $latex @opts main.tex
Pop-Location
Copy-Item -LiteralPath (Join-Path $build 'main.pdf') -Destination 'ReLab-rapport-enrichi.pdf'
```

Le PDF enrichi a été compilé avec pdfLaTeX et BibLaTeX/Biber. Le mode BibTeX reste disponible sur une installation où le paquet `logreq.sty` manque. Les deux modes utilisent `references.bib` et conservent les liens.

Après modification, vérifier le nombre de pages, les éventuelles références non résolues et le rendu des figures. Les fichiers intermédiaires restent dans `.build/`.
