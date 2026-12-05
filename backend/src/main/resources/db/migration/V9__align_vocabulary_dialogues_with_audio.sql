UPDATE vocabulary_items
SET dialogue_template = CASE LOWER(word)
    WHEN 'mata' THEN 'Ang aking ____ ay malinaw makakita.'
    WHEN 'kamay' THEN 'Gamitin ang iyong ____ para kumain.'
    WHEN 'ilong' THEN 'Amuyin ang bulaklak gamit ang ____.'
    WHEN 'bibig' THEN 'Ginagamit ko ang aking ____ sa pagsasalita.'
    WHEN 'tenga' THEN 'Pakinggan ang ibon gamit ang ____.'
    WHEN 'ulo' THEN 'Isuot ang sumbrero sa iyong ____.'
    WHEN 'paa' THEN 'Lumalakad ako gamit ang aking ____.'
    WHEN 'likod' THEN 'Tuwid dapat ang iyong ____ kapag nakaupo.'
    WHEN 'tiyan' THEN 'Busog ang aking ____ pagkatapos kumain.'
    WHEN 'noo' THEN 'Malamig ang tapat ng aking ____ kapag nilalagnat.'
    WHEN 'nanay' THEN 'Tinulungan ko si ____ sa paglilinis ng bahay.'
    WHEN 'tatay' THEN 'Nagluto si ____ ng masarap na ulam.'
    WHEN 'lola' THEN 'Masaya si ____ kapag ako ay bumibisita.'
    WHEN 'lolo' THEN 'Nagkuwento si ____ tungkol sa lumang panahon.'
    WHEN 'kuya' THEN 'Naglalaro kami ni ____ ng bola sa labas.'
    WHEN 'ate' THEN 'Tinutulungan ako ni ____ magbasa ng aklat.'
    WHEN 'bahay' THEN 'Malinis at maayos ang aming ____ ngayon.'
    WHEN 'kain' THEN 'Tayo na sa kusina at ____ ng tanghalian.'
    WHEN 'tulog' THEN 'Maaga akong magigising pagkatapos ng mahabang ____.'
END
WHERE (domain = 'self_body' AND LOWER(word) IN (
        'mata', 'kamay', 'ilong', 'bibig', 'tenga', 'ulo', 'paa', 'likod', 'tiyan', 'noo'
    ))
   OR (domain = 'family_home' AND LOWER(word) IN (
        'nanay', 'tatay', 'lola', 'lolo', 'kuya', 'ate', 'bahay', 'kain', 'tulog'
    ));
