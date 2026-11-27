---
name: fejl-jagt
description: Finder og retter én fejl i projektet, med en test der holder den væk. Brug når nogen beskriver en fejl.
---

# Fejl-jagt

Fejlen er den, brugeren beskriver i sin besked.

Ret præcis den fejl, og kun den. Brugeren er ikke udvikler: fortæl kort og på dansk, hvad du gør undervejs. Beskriver beskeden ingen fejl, så spørg efter den i én sætning, før du går i gang.

## 1. Find stedet

Projektet ligger i denne mappe. Find den fil, fejlen hører til. Oftest er det `index.html`. Er du i tvivl, så spørg.

## 2. Genskab fejlen

Åbn projektet i browseren, og prøv at få fejlen frem, som brugeren beskriver den. Kan du ikke genskabe den, så sig det, og spørg, hvordan den opstår, før du retter noget.

## 3. Find årsagen

Find den linje, der giver fejlen, og forklar årsagen i én sætning. Ligger reglen inde midt i tegning eller styring, så flyt den ud i en lille funktion for sig, hvis det kan lade sig gøre, så den kan testes.

## 4. Skriv en test, der fejler

Har projektet allerede tests, så tilføj ÉN ny test i samme stil, og kør dem, som projektet plejer.

Har projektet ingen tests, så lav `test.html` ved siden af `index.html`: en lille side, der kalder funktionen og viser hver test som grøn eller rød. Den kører i browseren, så der skal ikke installeres noget. Åbn den i browseren.

Testen beskriver den rigtige opførsel, så den fejler nu på grund af fejlen. Se den fejle, før du retter. Består den allerede, rammer den ikke fejlen: skriv den om.

## 5. Ret, og kør igen

Ret koden, så testen består. Ret ikke testen for at få den grøn, og slet ingen andre tests. Kør testene igen, til alt er grønt, og prøv projektet i browseren en gang til.

## 6. Fortæl, hvad der var galt

Afslut med tre korte linjer:

- **Fejlen:** hvad der skete, og hvorfor.
- **Rettelsen:** hvad du ændrede, og i hvilken fil.
- **Testen:** navnet på den nye test, der holder fejlen væk fremover.
