/* ── Biblioteca de menús mexicanos ──
   Platillos habituales en México, armados con los alimentos del catálogo del coach. Solo la baja el panel de coach, al
   abrir Catálogos > Nutrición > "Menús nuevos": ahí los revisa y agrega los que quiera. Nada entra solo a su base.

   Cómo se lee cada renglón:   clave Nombre del platillo [foto]: alimento cantidad, alimento cantidad…
   - La clave (d01, c01…) se vuelve el id del menú en la base (mx_d01). No se reutiliza: si un platillo se quita, su clave se retira.
   - Cantidades en gramos (leche y kéfir en ml), para unas 1,800 a 2,000 kcal al día. Al generar un plan se ajustan solas.
   - [foto] solo hace falta cuando el nombre no basta para elegirla (ver menuPhotoKey en ui_compartida.js).
   - Para que "Generar menús" los use sin decir que falta un grupo: desayuno y colación llevan carbohidrato, proteína, grasa
     y fruta; comida y cena llevan carbohidrato, proteína, grasa y verdura. Las "ligeras" son la excepción.
   - Pollo y res van en la comida; la cena es más ligera (pescado, atún, sándwich, huevo, queso). Lo pidió Azael el 1 ene 2027.
   - El nombre dice lo principal, no el adorno: así sigue siendo cierto cuando se cambia un ingrediente que no le gusta a alguien.
   La prueba pruebas/menus.js revisa grupos, calorías, cantidades y nombres repetidos. */
(function () {
  // Alimentos que ya están en su catálogo, por grupo. Cómo se llama aquí: [id en su base, nombre con el que está guardado].
  const SUYOS = {
    proteina: {
      'huevo': ['f10', 'Huevo Entero'], 'claras': ['f11', 'Claras de Huevo'],
      'jamón': ['f13', 'Jamón de Pavo'], 'tocino': ['f74', 'Tocino'], 'salchicha': ['f76', 'Salchicha de pavo'],
      'pollo': ['f2', 'Pechuga de Pollo sin Piel Cocida'], 'pollo molido': ['f68', 'Pollo molido'],
      'res molida': ['f3', 'Carne Molida 95/5'], 'bistec': ['f70', 'Filete de res (sirloin)'], 'arrachera': ['f71', 'Arrachera'],
      'birria': ['21d9190d-d6f8-489b-a9df-b31c6d048874', 'Birria'], 'hígado': ['f78', 'Hígado de res'],
      'lomo de cerdo': ['f72', 'Lomo de cerdo'], 'chuleta de cerdo': ['f5', 'Chuleta de Lomo de Cerdo'],
      'pescado': ['f8', 'Tilapia Cruda'], 'salmón': ['f7', 'Salmón Crudo'], 'atún': ['f6', 'Atún en Agua'],
      'camarón': ['f9', 'Camarón Crudo'], 'sardina': ['f84', 'Sardina en agua'],
      'panela': ['f15', 'Queso Panela'], 'oaxaca': ['f17', 'Queso Oaxaca'], 'queso fresco': ['f97', 'Queso fresco'],
      'requesón': ['f102', 'Requesón (ricotta)'], 'cottage': ['f14', 'Queso Cottage Bajo en Grasa'],
      'leche': ['f20', 'Leche Semidescremada'], 'yogurt': ['f21', 'Yogurt Griego Natural'], 'yogurt natural': ['f94', 'Yogurt natural bajo en grasa'],
      'kéfir': ['f96', 'Kéfir'], 'proteína': ['f18', 'Whey Protein Aislada (polvo)']
    },
    carbohidrato: {
      'tortilla': ['f31', 'Tortilla de Maíz'], 'tortilla de harina': ['f30', 'Tortilla de Harina Integral'], 'tostada': ['f32', 'Tostada de Maíz Horneada'],
      'pan integral': ['f28', 'Pan Integral de Trigo Bimbo'], 'pan blanco': ['f27', 'Pan Blanco'], 'pan árabe': ['f123', 'Pan pita'],
      'arroz': ['f22', 'Arroz Blanco Cocido'], 'pasta': ['f24', 'Pasta Cocida'], 'papa': ['f26', 'Papa Cocida'], 'camote': ['f129', 'Camote cocido'],
      'frijoles': ['f23', 'Frijoles Cocidos'], 'frijol negro': ['f113', 'Frijol negro cocido'], 'lentejas': ['f111', 'Lentejas cocidas'], 'garbanzos': ['f112', 'Garbanzos cocidos'],
      'elote': ['f131', 'Elote desgranado'], 'chícharos': ['f174', 'Chícharos (guisantes)'],
      'avena': ['f25', 'Avena Cruda'], 'granola': ['f126', 'Granola'], 'hojuelas de maíz': ['f128', 'Hojuelas de maíz'], 'miel': ['f34', 'Miel']
    },
    grasa: {
      'aguacate': ['f35', 'Aguacate'], 'guacamole': ['31038bd6-2c18-4e5d-b1fe-9a469d8f12da', 'Guacamole'], 'aceite': ['f36', 'Aceite de Oliva'],
      'crema de cacahuate': ['f182', 'Crema de cacahuate'], 'cacahuate': ['f181', 'Cacahuate'], 'almendra': ['f38', 'Almendras'], 'nuez': ['f39', 'Nuez'],
      'chía': ['f186', 'Semilla de chía'], 'pepita': ['f189', 'Semilla de calabaza'], 'coco': ['f151', 'Coco fresco'],
      'mayonesa light': ['f201', 'Mayonesa light'], 'aceitunas': ['f192', 'Aceitunas']
    },
    fruta: {
      'plátano': ['f40', 'Plátano'], 'manzana': ['f41', 'Manzana'], 'mango': ['f42', 'Mango'], 'piña': ['f43', 'Piña'], 'fresa': ['f44', 'Fresa'],
      'papaya': ['f45', 'Papaya'], 'melón': ['f46', 'Melón (cantalupo)'], 'sandía': ['f47', 'Sandía'], 'pera': ['f48', 'Pera'], 'uvas': ['f49', 'Uvas'],
      'naranja': ['f136', 'Naranja'], 'mandarina': ['f137', 'Mandarina'], 'toronja': ['f138', 'Toronja'], 'kiwi': ['f139', 'Kiwi'],
      'durazno': ['f141', 'Durazno'], 'mora azul': ['f144', 'Mora azul (blueberry)'], 'guayaba': ['f152', 'Guayaba'], 'pasas': ['f150', 'Pasas']
    },
    verdura: {
      'zanahoria': ['f50', 'Zanahoria'], 'brócoli': ['f51', 'Brócoli'], 'espinaca': ['f52', 'Espinaca Cruda'], 'calabacita': ['f53', 'Calabacita (zucchini)'],
      'pepino': ['f54', 'Pepino'], 'lechuga': ['f55', 'Lechuga Romana'], 'jitomate': ['f56', 'Jitomate (tomate Rojo)'], 'ejotes': ['f58', 'Ejote (judía Verde)'],
      'champiñones': ['f59', 'Champiñones'], 'apio': ['f60', 'Apio'], 'pimiento rojo': ['f62', 'Pimiento Morrón (rojo)'], 'pimiento verde': ['f161', 'Pimiento verde'],
      'nopales': ['f64', 'Nopales Crudos'], 'chayote': ['f65', 'Chayote'], 'jícama': ['f66', 'Jícama'], 'col': ['f155', 'Col (repollo)'],
      'cebolla': ['f164', 'Cebolla'], 'cebolla morada': ['f165', 'Cebolla morada'], 'rábano': ['f169', 'Rábano'], 'espárragos': ['f170', 'Espárragos']
    }
  };

  // Los que no estaban en su catálogo. Valores por 100 g: [id, nombre, grupo, kcal, proteína, carbohidrato, grasa, gramos de 1 equivalente,
  // medida casera, lo que pesa la medida, de dónde salen, vitaminas y minerales en el orden de VITAMINAS ('-' = sin dato)].
  // Los nombres dicen lo que puede dar alergia, porque el aviso del expediente compara por nombre.
  const VITAMINAS = 'fiber_g sugar_g calcium_mg iron_mg magnesium_mg phosphorus_mg potassium_mg sodium_mg zinc_mg copper_mg selenium_mcg vitamin_c_mg vitamin_b1_mg vitamin_b2_mg vitamin_b3_mg vitamin_b6_mg folate_mcg vitamin_b12_mcg vitamin_a_mcg vitamin_e_mg vitamin_d_mcg vitamin_k_mcg saturated_fat_g cholesterol_mg'.split(' ');
  const NUEVOS = {
    'bolillo': ['mx_bolillo', 'Bolillo o telera', 'carbohidrato', 305, 9.5, 65, 0.8, 20, '1 pieza', 60, 'SMAE: un tercio de pieza (20 g) es 1 equivalente'],
    'galletas saladas': ['mx_galletas_saladas', 'Galletas saladas', 'carbohidrato', 418, 9.5, 74, 8.6, 17, '5 piezas', 15, 'USDA 18228', '2.8 1.29 19 5.57 23 102 152 941 0.69 0.139 10.3 0 0.702 0.487 6.442 0.086 134 0.09 1 1.15 0 25.4 1.653 0'],
    'maíz pozolero': ['mx_maiz_pozolero', 'Maíz pozolero cocido', 'carbohidrato', 72, 1.5, 14.3, 0.9, 95, '1 taza', 165, 'USDA 20030', '2.5 1.82 10 0.62 16 35 9 345 1.05 0.03 3 0 0.003 0.006 0.033 0.005 1 0 0 0.05 0 0.2 0.123 0'],
    'amaranto': ['mx_amaranto', 'Amaranto tostado', 'carbohidrato', 371, 13.6, 65.3, 7, 19, '¼ taza', 19, 'USDA 20001; IMSS: ¼ de taza es 1 equivalente', '6.7 1.69 159 7.61 248 557 508 4 2.87 0.525 18.7 4.2 0.116 0.2 0.923 0.591 82 0 0 1.19 0 0 1.459 0'],
    'chorizo': ['mx_chorizo', 'Chorizo', 'proteina', 455, 24.1, 1.9, 38.3, 12, '1 pieza', 60, 'USDA 07019', '0 0 8 1.59 18 150 398 1235 3.41 0.08 21.1 0 0.63 0.3 5.131 0.53 2 2 0 0.22 1.5 1.6 14.38 88'],
    'res deshebrada': ['mx_res_deshebrada', 'Res deshebrada (falda cocida)', 'proteina', 237, 28, 0, 13, 25, null, null, 'USDA 13069', '0 0 6 3.47 24 267 351 72 6.05 0.124 30.8 0 0.14 0.19 4.6 0.36 9 3.41 0 0.14 0.2 1.6 5.54 71'],
    'crema': ['mx_crema', 'Crema ácida', 'grasa', 198, 2.4, 4.6, 19.4, 24, '1 cucharada', 12, 'USDA 01056', '0 3.41 101 0.07 10 76 125 31 0.33 0.018 3.7 0.9 0.02 0.168 0.093 0.041 6 0.21 124 0.38 0 1.5 10.14 59'],
    'mole': ['mx_mole_poblano', 'Mole poblano (lleva cacahuate, almendra y pan)', 'grasa', 164, 3.5, 12.9, 11, 30, '2 cucharadas', 30, 'USDA 06136, mole hecho en casa'],
    'tomate verde': ['mx_tomate_verde', 'Tomate verde', 'verdura', 32, 1, 5.8, 1, 80, '1 pieza', 34, 'USDA 11954', '1.9 3.93 7 0.62 20 39 268 1 0.22 0.079 0.5 11.7 0.044 0.035 1.85 0.056 7 0 6 0.38 0 10.1 0.139 0'],
    'chile poblano': ['mx_chile_poblano', 'Chile poblano', 'verdura', 20, 0.9, 4.6, 0.2, 100, '1 pieza', 65, 'USDA 11333 (pimiento verde, la misma especie)', '1.7 2.4 10 0.34 10 20 175 3 0.13 0.066 0 80.4 0.057 0.028 0.48 0.224 10 0 18 0.37 0 7.4 0.058 0'],
    'flor de calabaza': ['mx_flor_calabaza', 'Flor de calabaza', 'verdura', 15, 1, 3.3, 0.1, 100, '1 taza', 33, 'USDA 11416', '- - 39 0.7 24 49 173 5 - - 0.7 28 0.042 0.075 0.69 - 59 0 97 - 0 - 0.036 0'],
    'cacao': ['mx_cacao', 'Cacao en polvo sin azúcar', 'otro', 228, 19.6, 57.9, 13.7, 5, '1 cucharada', 5, 'USDA 19165', '37 1.75 128 13.86 499 734 1524 21 6.81 3.788 14.3 0 0.078 0.241 2.185 0.118 32 0 0 0.1 0 2.5 8.07 0']
  };

  const RECETAS = `
# Desayuno | Con huevo
d01 Huevo con jamón: huevo 100, jamón 40, frijoles 85, tortilla 60, jitomate 60, aceite 5, papaya 140
d02 Huevo con tocino: huevo 100, tocino 15, pan integral 60, aguacate 30, jitomate 60, melón 160
d03 Huevo con salchicha: huevo 100, salchicha 45, tortilla 60, jitomate 60, cebolla 20, aceite 5, naranja 130
d04 Huevo con chorizo: huevo 100, chorizo 20, frijoles 85, tortilla 60, aguacate 30, sandía 200
d05 Huevo a la mexicana: huevo 100, jitomate 80, cebolla 20, frijoles 85, tortilla 60, aceite 5, papaya 140
d06 Huevos tirados con frijol negro: huevo 100, frijol negro 120, cebolla 20, tortilla 60, aceite 5, piña 120
d07 Huevo con nopales: huevo 100, nopales 100, jitomate 60, cebolla 20, frijoles 85, tortilla 60, aceite 5, guayaba 90
d08 Huevo con ejotes: huevo 100, ejotes 80, jitomate 60, cebolla 20, tortilla 90, aceite 5, mandarina 120
d09 Huevo con papas: huevo 100, papa 100, cebolla 20, jitomate 60, tortilla 60, aceite 5, melón 160
d10 Huevo con calabacitas y elote: huevo 100, calabacita 100, elote 50, jitomate 60, cebolla 20, tortilla 60, aceite 5, pera 100
d11 Huevo con champiñones: huevo 100, champiñones 80, cebolla 20, frijoles 85, tortilla 60, aceite 5, manzana 110
d12 Huevo con rajas de poblano: huevo 100, chile poblano 65, cebolla 20, elote 50, tortilla 60, crema 24, mango 100
d13 Huevo en salsa verde: huevo 100, tomate verde 100, cebolla 20, frijoles 85, tortilla 60, aceite 5, papaya 140
d14 Huevos ahogados en salsa roja con nopales: huevo 100, jitomate 120, cebolla 20, nopales 80, tortilla 90, aceite 5, melón 160
d15 Huevos rancheros: huevo 100, tortilla 60, jitomate 100, cebolla 20, frijoles 85, aceite 5, naranja 130
d16 Huevos divorciados: huevo 100, tortilla 60, jitomate 60, tomate verde 60, cebolla 20, frijoles 85, aceite 5, sandía 200
d17 Huevos motuleños: huevo 100, tostada 30, jamón 30, frijol negro 85, chícharos 30, jitomate 80, queso fresco 15, aceite 5, plátano 60
d18 Huevos estrellados con frijoles y aguacate: huevo 100, frijoles 85, tortilla 60, aguacate 30, jitomate 40, papaya 140
d19 Migas con huevo: huevo 100, tortilla 90, jitomate 80, cebolla 20, queso fresco 20, aceite 5, plátano 60
d20 Chilaquiles verdes con huevo [huevos]: tortilla 90, huevo 100, tomate verde 120, cebolla 20, queso fresco 20, crema 24, papaya 140
d21 Chilaquiles rojos con huevo [huevos]: tortilla 90, huevo 100, jitomate 120, cebolla 20, queso fresco 20, crema 24, melón 160
d22 Omelette de jamón y queso: huevo 100, jamón 30, oaxaca 20, jitomate 60, pan integral 60, aceite 5, fresa 150
d23 Omelette de espinaca y panela: huevo 100, espinaca 40, panela 40, jitomate 50, tortilla 60, aceite 5, kiwi 100
d24 Omelette de flor de calabaza con queso: huevo 100, flor de calabaza 40, oaxaca 25, cebolla 20, tortilla 75, aceite 5, uvas 85
d25 Omelette de claras con verduras: claras 150, huevo 50, calabacita 50, pimiento rojo 40, champiñones 40, pan integral 60, aguacate 30, toronja 150
d26 Enfrijoladas con huevo y queso fresco [huevos]: tortilla 75, frijol negro 100, huevo 50, queso fresco 40, cebolla 20, crema 24, naranja 130
d27 Entomatadas con huevo y queso fresco: tortilla 90, jitomate 120, huevo 50, queso fresco 40, cebolla 20, crema 24, piña 120

# Desayuno | Tacos, tortas y tostadas con huevo
d30 Tacos de huevo con jamón [huevos]: tortilla 90, huevo 100, jamón 40, jitomate 60, cebolla 20, aceite 5, papaya 140
d31 Tacos de huevo con frijoles [huevos]: tortilla 90, huevo 100, frijoles 60, aguacate 30, jitomate 40, mandarina 120
d32 Tacos de papa con chorizo y huevo [huevos]: tortilla 75, papa 80, chorizo 20, huevo 100, cebolla 20, aguacate 30, naranja 130
d33 Tacos de huevo a la mexicana [huevos]: tortilla 90, huevo 100, jitomate 80, cebolla 20, aguacate 30, sandía 200
d34 Burrito de huevo con frijoles y queso [huevos]: tortilla de harina 60, huevo 100, frijoles 60, oaxaca 20, jitomate 40, aguacate 30, manzana 110
d35 Burrito de huevo con jamón y champiñones [huevos]: tortilla de harina 60, huevo 100, jamón 30, champiñones 60, jitomate 40, aguacate 30, uvas 85
d36 Tostadas de huevo con frijoles [huevos]: tostada 30, huevo 100, frijoles 60, lechuga 30, jitomate 50, queso fresco 15, aguacate 30, sandía 200
d37 Torta de huevo con jamón: bolillo 60, huevo 100, jamón 30, jitomate 40, lechuga 20, aguacate 30, melón 160
d38 Torta de huevo con frijoles y aguacate: bolillo 60, huevo 100, frijoles 45, jitomate 40, cebolla 10, aguacate 30, papaya 140
d39 Torta de huevo con chorizo: bolillo 60, huevo 100, chorizo 15, frijoles 30, jitomate 40, aguacate 30, piña 120
d40 Sándwich de huevo con jamón: pan integral 60, huevo 100, jamón 30, jitomate 40, lechuga 20, aguacate 30, uvas 85
d41 Pan tostado con aguacate y huevo [huevos]: pan integral 60, huevo 100, aguacate 40, jitomate 50, fresa 150

# Desayuno | Sin huevo
d45 Molletes con panela y pico de gallo: bolillo 60, frijoles 85, panela 60, jitomate 60, cebolla 20, aguacate 30, papaya 140
d46 Molletes con jamón y queso: bolillo 60, frijoles 85, jamón 40, oaxaca 30, jitomate 60, aguacate 30, naranja 130
d47 Sándwich de jamón con panela y aguacate: pan integral 60, jamón 50, panela 40, jitomate 40, lechuga 20, aguacate 30, mandarina 120
d48 Sincronizadas de jamón y queso [sandwich]: tortilla de harina 60, jamón 50, oaxaca 30, jitomate 40, aguacate 30, manzana 110
d49 Quesadillas de champiñones: tortilla 90, oaxaca 45, champiñones 80, cebolla 20, aguacate 30, mango 100
d50 Tostadas de aguacate con panela: tostada 30, frijoles 60, panela 70, jitomate 40, aguacate 40, guayaba 90
d51 Panela asada con nopales y frijoles [ensalada]: panela 90, nopales 100, jitomate 60, frijoles 85, tortilla 60, aceite 5, sandía 200
d52 Chilaquiles verdes con panela: tortilla 90, tomate verde 120, cebolla 20, panela 80, crema 24, piña 120

# Desayuno | Avena, hot cakes y yogurt
d60 Avena con leche, plátano y nuez: avena 45, leche 250, plátano 60, nuez 10
d61 Avena remojada con yogurt y fresa: avena 45, yogurt 150, leche 100, fresa 150, chía 10
d62 Avena con mango y coco: avena 45, leche 250, mango 100, coco 15
d63 Avena con cacao y plátano: avena 45, leche 250, cacao 5, plátano 60, crema de cacahuate 10
d64 Avena con manzana y huevo cocido: avena 45, leche 200, manzana 110, almendra 10, huevo 50
d65 Hot cakes de avena con manzana y nuez: avena 50, huevo 100, leche 60, miel 10, manzana 110, nuez 10
d66 Hot cakes de avena con yogurt y fresa: avena 50, huevo 50, claras 60, yogurt 100, fresa 150, almendra 10
d67 Pan francés con fresa [fruta]: pan integral 60, huevo 100, leche 60, fresa 150, crema de cacahuate 10
d68 Cereal de maíz con leche y plátano: hojuelas de maíz 40, leche 300, plátano 60, almendra 10
d69 Amaranto con leche y fresa [avena]: amaranto 40, leche 250, fresa 150, nuez 10
d70 Yogurt con granola y papaya: yogurt 200, granola 40, papaya 140, almendra 10
d71 Yogurt con avena, manzana y nuez: yogurt 200, avena 40, manzana 110, nuez 10

# Desayuno | Licuados y batidos
d75 Licuado de plátano con avena y crema de cacahuate: leche 300, avena 40, plátano 60, crema de cacahuate 15
d76 Licuado de papaya con avena y nuez: leche 300, avena 40, papaya 140, nuez 10
d77 Batido de proteína con avena y fresa: proteína 30, leche 200, avena 40, fresa 150, almendra 10
d78 Batido de proteína con cacao, plátano y avena: proteína 30, leche 200, avena 40, plátano 60, cacao 5, crema de cacahuate 10

# Comida | Pollo
c01 Pollo a la plancha con arroz y ensalada: pollo 120, arroz 150, lechuga 60, jitomate 60, pepino 60, aceite 5, aguacate 30
c02 Pollo a la plancha con puré de papa y ejotes: pollo 120, papa 200, leche 30, ejotes 100, zanahoria 50, aceite 10
c03 Pollo a la plancha con espagueti y calabacitas: pollo 120, pasta 160, calabacita 120, jitomate 60, aceite 10
c04 Pollo asado con camote y brócoli: pollo 120, camote 200, brócoli 120, aceite 10
c05 Pollo en salsa verde con nopales: pollo 120, tomate verde 100, nopales 100, cebolla 20, arroz 100, tortilla 60, aceite 5, aguacate 30
c06 Pollo en jitomate con calabacitas: pollo 120, jitomate 100, calabacita 120, cebolla 20, arroz 100, tortilla 60, aceite 10
c07 Pollo con mole, arroz y ensalada: pollo 120, mole 60, arroz 130, tortilla 30, lechuga 60, jitomate 60, pepino 60
c08 Pollo en pipián con arroz: pollo 120, pepita 15, tomate verde 80, calabacita 100, arroz 120, tortilla 30
c09 Pollo en adobo con papas: pollo 120, papa 150, jitomate 80, cebolla 20, lechuga 60, tortilla 30, aceite 10
c10 Pollo pibil con frijol negro: pollo 120, cebolla morada 60, naranja 50, col 60, frijol negro 100, tortilla 60, aceite 5, aguacate 30
c11 Pollo con nopales a la mexicana: pollo 120, nopales 120, jitomate 60, cebolla 20, frijoles 85, tortilla 60, aceite 5, aguacate 30
c12 Pollo con rajas y elote: pollo 120, chile poblano 80, cebolla 30, elote 60, arroz 100, crema 36
c13 Calabacitas con pollo y elote: pollo 120, calabacita 150, elote 60, jitomate 60, cebolla 20, tortilla 60, aceite 5, aguacate 30
c14 Arroz con pollo y verduras [pollo]: pollo 120, arroz 180, zanahoria 50, chícharos 30, pimiento rojo 50, jitomate 50, aceite 10
c15 Milanesa de pollo horneada con papas y ensalada [pollo]: pollo 120, avena 20, papa 150, lechuga 60, jitomate 60, pepino 60, aceite 10
c16 Pechuga rellena de espinaca y panela con arroz: pollo 110, panela 30, espinaca 50, zanahoria 80, arroz 150, aceite 10
c17 Albóndigas de pollo en chipotle con arroz: pollo molido 140, jitomate 120, calabacita 60, zanahoria 40, arroz 150, aceite 5
c18 Tinga de pollo con tostadas: pollo 110, jitomate 80, cebolla 50, lechuga 40, tostada 45, frijoles 60, queso fresco 15, crema 24, aguacate 20

# Comida | Tacos, tostadas y antojitos de pollo
c20 Tostadas de pollo con frijoles: tostada 45, pollo 110, frijoles 60, lechuga 60, jitomate 60, cebolla 10, queso fresco 15, crema 24, aguacate 20
c21 Enchiladas verdes de pollo: tortilla 90, pollo 110, tomate verde 120, cebolla 20, lechuga 40, queso fresco 20, crema 36
c22 Enchiladas rojas de pollo: tortilla 90, pollo 110, jitomate 120, cebolla 20, lechuga 40, queso fresco 20, crema 36
c23 Enmoladas de pollo [tacos]: tortilla 90, pollo 110, mole 60, queso fresco 20, lechuga 60, jitomate 60, cebolla 20
c24 Enfrijoladas de pollo: tortilla 90, frijol negro 100, pollo 100, queso fresco 20, lechuga 60, jitomate 60, cebolla 20, aguacate 45
c25 Flautas de pollo horneadas: tortilla 90, pollo 110, lechuga 60, jitomate 60, cebolla 20, queso fresco 20, crema 24, aguacate 30
c26 Fajitas de pollo con pimientos: pollo 120, pimiento rojo 60, pimiento verde 60, cebolla 40, tortilla 90, aceite 5, aguacate 30
c27 Tacos de pollo al pastor: pollo 120, piña 40, cebolla 30, nopales 80, tortilla 90, aceite 5, aguacate 30
c28 Alambre de pollo con queso: pollo 110, oaxaca 20, pimiento verde 80, cebolla 50, tortilla 90, aguacate 45
c29 Torta de pollo con frijoles y aguacate: bolillo 60, pollo 110, frijoles 60, aguacate 45, jitomate 50, lechuga 30, jícama 80

# Comida | Caldos, sopas y pastas con pollo
c31 Caldo de pollo con verduras y arroz: pollo 120, zanahoria 50, calabacita 60, chayote 60, papa 80, arroz 80, tortilla 30, aguacate 45
c32 Caldo tlalpeño: pollo 110, garbanzos 80, zanahoria 50, ejotes 40, jitomate 40, arroz 80, tortilla 30, panela 20, aguacate 45
c33 Sopa de tortilla con pollo: tortilla 90, pollo 110, jitomate 120, cebolla 20, panela 20, crema 12, aguacate 30
c34 Sopa de fideo con pollo y verduras: pasta 160, pollo 120, jitomate 80, zanahoria 50, calabacita 50, aceite 5, aguacate 30
c35 Pozole de pollo: maíz pozolero 220, pollo 120, lechuga 80, rábano 30, cebolla 20, tostada 15, aguacate 45
c36 Espagueti con pollo y rajas: pasta 160, pollo 110, chile poblano 80, cebolla 30, elote 30, crema 36
c37 Ensalada rusa con pollo: papa 150, zanahoria 80, chícharos 50, pollo 120, lechuga 40, mayonesa light 30, galletas saladas 15
c38 Ensalada de pollo con elote y aguacate: pollo 120, lechuga 100, jitomate 60, pepino 60, elote 80, tostada 30, aguacate 45

# Comida | Res
c40 Bistec a la mexicana: bistec 110, jitomate 100, cebolla 40, frijoles 85, tortilla 60, aceite 5, aguacate 30
c41 Bistec encebollado con arroz: bistec 110, cebolla 80, lechuga 50, jitomate 50, arroz 150, aceite 10
c42 Bistec con papas en salsa roja: bistec 110, papa 150, jitomate 100, cebolla 30, tortilla 60, aceite 10
c43 Bistec con nopales: bistec 110, nopales 120, jitomate 50, cebolla 30, frijoles 85, tortilla 60, aceite 5, aguacate 30
c44 Bistec en salsa verde con calabacitas: bistec 110, tomate verde 100, calabacita 120, cebolla 20, arroz 100, tortilla 30, aceite 5, aguacate 30
c45 Bistec con ejotes en jitomate: bistec 110, ejotes 120, jitomate 80, cebolla 20, frijoles 60, tortilla 60, aceite 10
c46 Res con brócoli y arroz: bistec 110, brócoli 120, zanahoria 50, arroz 170, aceite 10
c47 Bistec asado con espagueti y ensalada: bistec 110, pasta 160, lechuga 60, jitomate 60, pepino 60, aceite 5, aguacate 30
c48 Carne asada con nopales y frijoles: arrachera 110, nopales 120, cebolla 40, frijoles 85, tortilla 60, guacamole 60
c49 Milanesa de res horneada con arroz y ensalada: bistec 110, avena 20, arroz 120, lechuga 60, jitomate 60, pepino 60, aceite 10
c50 Estofado de res con papa y zanahoria: bistec 110, papa 130, zanahoria 80, chícharos 30, jitomate 80, cebolla 20, tortilla 30, aceite 10
c51 Hígado encebollado con arroz [carne]: hígado 150, cebolla 80, jitomate 60, arroz 130, tortilla 30, aceite 10
c52 Huaraches de nopal con bistec: nopales 200, bistec 100, frijoles 120, elote 50, queso fresco 20, jitomate 60, cebolla 20, aguacate 45

# Comida | Tacos, tostadas y antojitos de res
c55 Tacos de carne asada: arrachera 110, tortilla 90, jitomate 60, cebolla 30, pepino 60, guacamole 60
c56 Fajitas de res con pimientos: bistec 110, pimiento rojo 60, pimiento verde 60, cebolla 40, tortilla 90, aceite 5, aguacate 30
c57 Alambre de res con queso: bistec 100, oaxaca 20, pimiento verde 80, cebolla 50, tortilla 90, aguacate 45
c58 Tacos de birria de res: birria 90, tortilla 90, cebolla 30, col 60, rábano 30, aguacate 45
c59 Tacos de deshebrada en salsa verde: res deshebrada 90, tomate verde 100, nopales 80, cebolla 20, tortilla 90, aguacate 45
c60 Tostadas de tinga de res: res deshebrada 90, jitomate 80, cebolla 50, lechuga 40, tostada 45, frijoles 60, crema 36
c61 Salpicón de res con tostadas [ensalada]: res deshebrada 90, lechuga 60, jitomate 60, cebolla morada 20, rábano 30, tostada 45, aguacate 45
c62 Tostadas de picadillo: tostada 45, res molida 150, zanahoria 50, papa 50, jitomate 60, lechuga 40, crema 24, aguacate 20
c63 Hamburguesa casera: res molida 150, pan blanco 75, panela 20, lechuga 40, jitomate 50, cebolla 20, jícama 80, mayonesa light 10, aguacate 30

# Comida | Carne molida, caldos y pasta con res
c65 Picadillo con arroz: res molida 150, papa 50, zanahoria 50, chícharos 30, jitomate 80, cebolla 20, arroz 120, aceite 10
c66 Albóndigas en chipotle con arroz [carne]: res molida 150, jitomate 120, calabacita 80, arroz 150, aceite 5, aguacate 30
c67 Tortitas de carne en salsa verde con nopales: res molida 140, huevo 20, tomate verde 120, nopales 80, arroz 130, aceite 10
c68 Calabacitas con carne molida y elote: res molida 150, calabacita 150, elote 60, jitomate 60, cebolla 20, tortilla 60, aceite 5, aguacate 30
c69 Chiles rellenos de picadillo, sin capear: chile poblano 130, res molida 150, papa 50, zanahoria 30, jitomate 80, arroz 130, aceite 10
c70 Espagueti a la boloñesa: pasta 180, res molida 150, jitomate 120, zanahoria 50, cebolla 20, aceite 10
c71 Caldo de res con verduras: res deshebrada 90, elote 80, papa 80, zanahoria 50, calabacita 60, chayote 60, tortilla 30, aguacate 45
c72 Mole de olla [sopa]: res deshebrada 90, elote 100, ejotes 60, calabacita 80, jitomate 40, tortilla 60, aceite 5, aguacate 30
c73 Carne en su jugo [sopa]: bistec 110, tocino 10, frijoles 120, tomate verde 80, cebolla 20, rábano 30, tortilla 60, aguacate 45

# Comida | Cerdo
c75 Cerdo en salsa verde con calabacitas: lomo de cerdo 150, tomate verde 100, calabacita 120, cebolla 20, frijoles 85, tortilla 60, aceite 5, aguacate 30
c76 Chuleta de cerdo con frijoles y nopales: chuleta de cerdo 120, nopales 120, jitomate 60, frijoles 100, tortilla 60, aceite 5, aguacate 30
c77 Lomo de cerdo en adobo con arroz y ensalada: lomo de cerdo 150, arroz 150, lechuga 60, pepino 60, zanahoria 50, aceite 10
c78 Cochinita pibil con frijol negro [carne]: lomo de cerdo 150, cebolla morada 60, naranja 50, pepino 60, frijol negro 100, tortilla 75, aceite 10
c79 Tacos al pastor: lomo de cerdo 150, piña 40, cebolla 30, nopales 80, tortilla 90, aceite 5, aguacate 30
c80 Pozole rojo de cerdo: maíz pozolero 220, lomo de cerdo 150, lechuga 80, rábano 30, cebolla 20, tostada 15, aguacate 45

# Comida | Pescado, mariscos y sin carne
c85 Pescado a la veracruzana con arroz: pescado 180, jitomate 120, cebolla 40, pimiento verde 30, aceitunas 20, arroz 170, aceite 10
c86 Pescado empanizado al horno con papas y ensalada: pescado 180, avena 20, papa 150, lechuga 60, jitomate 60, pepino 60, aceite 10
c87 Salmón a la plancha con papas y brócoli: salmón 120, papa 200, brócoli 120, aceite 5
c88 Camarones a la mexicana con arroz: camarón 180, jitomate 100, cebolla 30, pimiento verde 40, arroz 170, aceite 5, aguacate 30
c89 Caldo de camarón con verduras: camarón 180, papa 130, zanahoria 80, jitomate 80, cebolla 20, tostada 30, aceite 5, aguacate 30
c90 Coctel de camarón: camarón 180, jitomate 80, pepino 60, cebolla 20, galletas saladas 45, aguacate 60
c92 Lentejas guisadas con panela [sopa]: lentejas 200, zanahoria 50, jitomate 60, cebolla 20, panela 90, tortilla 30, aceite 10
c93 Chiles rellenos de queso, sin capear: chile poblano 130, panela 100, jitomate 100, cebolla 20, arroz 100, frijoles 60, aceite 5, aguacate 30

# Cena | Pescado y mariscos
n01 Pescado empapelado con verduras: pescado 150, calabacita 60, zanahoria 50, pimiento rojo 40, cebolla 20, papa 170, aceite 5
n02 Pescado al mojo de ajo con ensalada: pescado 150, lechuga 60, jitomate 60, pepino 60, tortilla 60, aceite 5
n03 Pescado en salsa verde con nopales: pescado 150, tomate verde 100, nopales 100, cebolla 20, tortilla 60, aceite 5
n04 Pescado a la mexicana: pescado 150, jitomate 100, cebolla 30, arroz 120, aguacate 30
n05 Tacos de pescado con ensalada de col: pescado 150, tortilla 60, col 70, zanahoria 30, jitomate 40, aguacate 30
n06 Tostadas de ceviche de pescado: pescado 150, tostada 30, jitomate 60, pepino 60, cebolla morada 20, aguacate 30
n07 Salmón con espárragos y papa: salmón 110, espárragos 100, zanahoria 60, papa 150, aceite 5
n08 Tacos de camarón con col: camarón 140, tortilla 60, col 70, jitomate 40, cebolla 20, aguacate 30
n09 Camarones con nopales: camarón 140, nopales 120, jitomate 60, cebolla 20, tortilla 60, aceite 5
n10 Aguachile de camarón con tostadas: camarón 140, pepino 100, cebolla morada 30, tostada 30, aguacate 30
n11 Sardinas en jitomate con tortillas: sardina 100, jitomate 100, cebolla 30, tortilla 60, aguacate 30
n12 Sopa de pescado con verduras: pescado 150, papa 80, zanahoria 50, calabacita 50, jitomate 60, tortilla 30, aceite 5

# Cena | Atún
n15 Tostadas de atún a la mexicana: atún 100, tostada 30, jitomate 60, cebolla 20, lechuga 30, aguacate 30
n16 Ensalada de atún con elote y galletas: atún 100, elote 50, lechuga 60, jitomate 60, pepino 60, mayonesa light 15, galletas saladas 20
n17 Sándwich de atún: pan integral 60, atún 100, mayonesa light 15, apio 20, zanahoria 40, lechuga 30, jitomate 50
n18 Wrap de atún con verduras: tortilla de harina 60, atún 100, lechuga 40, zanahoria 40, pepino 40, aguacate 30
n19 Quesadillas de atún: tortilla 60, atún 70, oaxaca 25, lechuga 50, jitomate 50, pepino 60, aguacate 30
n20 Ensalada de coditos con atún [pasta]: pasta 130, atún 100, apio 30, zanahoria 40, pimiento rojo 30, mayonesa light 20
n21 Papa rellena de atún: papa 220, atún 90, jitomate 50, cebolla 10, brócoli 80, crema 24
n22 Jitomates rellenos de atún [ensalada]: jitomate 200, atún 100, elote 50, cebolla 10, mayonesa light 20, galletas saladas 20
n23 Aguacate relleno de atún [ensalada]: aguacate 50, atún 100, jitomate 60, cebolla 10, lechuga 50, pepino 50, tostada 30
n24 Tortitas de atún con ensalada: atún 90, huevo 50, avena 35, lechuga 60, jitomate 60, zanahoria 40, aceite 5
n25 Chile poblano relleno de atún: chile poblano 130, atún 100, jitomate 40, cebolla 20, elote 50, tortilla 30, crema 24
n26 Nopales con atún y tostadas [ensalada]: nopales 150, atún 100, jitomate 60, cebolla 20, tostada 30, aguacate 30
n27 Ensalada de garbanzos con atún: garbanzos 120, atún 80, jitomate 60, pepino 60, cebolla morada 20, aceite 5

# Cena | Sándwiches, tortas y wraps
n30 Sándwich de jamón y panela con verduras: pan integral 60, jamón 50, panela 40, lechuga 30, jitomate 50, jícama 60, aguacate 30
n31 Sándwich de panela con espinaca y aguacate: pan integral 60, panela 80, espinaca 20, jitomate 60, zanahoria 50, aguacate 30
n32 Sándwich de ensalada de huevo: pan integral 60, huevo 100, mayonesa light 15, apio 20, lechuga 30, jitomate 50, zanahoria 40
n33 Wrap de jamón y queso panela: tortilla de harina 60, jamón 50, panela 40, lechuga 40, zanahoria 40, jitomate 40, aguacate 30
n34 Torta de jamón con panela y aguacate: bolillo 60, jamón 50, panela 40, jitomate 50, lechuga 30, jícama 60, aguacate 30
n35 Pizza casera en pan árabe: pan árabe 60, jitomate 60, oaxaca 40, jamón 40, champiñones 60, pimiento verde 30, aceite 5
n36 Molletes con champiñones y panela: bolillo 45, frijoles 50, panela 70, champiñones 80, jitomate 50, cebolla 20, aguacate 30

# Cena | Huevo
n40 Tacos de huevo con ejotes [huevos]: huevo 100, ejotes 80, jitomate 60, cebolla 20, tortilla 60, aceite 5
n41 Tostadas de huevo con nopales [huevos]: huevo 100, nopales 80, jitomate 50, cebolla 20, tostada 30, aguacate 30
n42 Omelette de verduras con tortilla: huevo 100, calabacita 50, champiñones 50, pimiento rojo 40, tortilla 60, aceite 5
n43 Ensalada de huevo con papa y ejotes: huevo 100, papa 150, ejotes 80, jitomate 60, lechuga 40, aceite 5
n44 Calabacitas con huevo: huevo 100, calabacita 150, jitomate 60, cebolla 20, tortilla 60, aceite 5
n45 Burritos de huevo con rajas [huevos]: tortilla de harina 60, huevo 100, chile poblano 65, cebolla 20, jitomate 40, aguacate 30
n46 Torta de huevo con ejotes: bolillo 60, huevo 100, ejotes 60, jitomate 50, cebolla 10, aguacate 30

# Cena | Quesadillas, tacos y tostadas sin carne
n50 Quesadillas de flor de calabaza: tortilla 60, oaxaca 45, flor de calabaza 50, cebolla 20, lechuga 50, jitomate 50, aguacate 30
n51 Quesadillas de nopales: tortilla 60, oaxaca 45, nopales 100, jitomate 60, cebolla 20, aguacate 30
n52 Quesadillas de rajas con elote: tortilla 60, oaxaca 40, chile poblano 65, elote 40, cebolla 20, lechuga 50, crema 24
n53 Tostadas de frijol con panela: tostada 30, frijoles 60, panela 80, lechuga 50, jitomate 60, cebolla morada 20, aguacate 30
n54 Tacos de rajas con panela: tortilla 60, chile poblano 80, cebolla 30, elote 40, panela 90, crema 24
n55 Tacos de champiñones con queso: tortilla 75, champiñones 120, cebolla 30, oaxaca 45, aguacate 30
n56 Tacos dorados de papa, horneados: tortilla 60, papa 100, panela 80, col 60, jitomate 60, cebolla 10, crema 24

# Cena | Sopas, verduras y quesos
n60 Calabacitas a la mexicana con panela: calabacita 180, elote 60, jitomate 60, cebolla 20, panela 90, tortilla 30, aceite 5
n61 Ensalada de nopales con panela: nopales 150, jitomate 60, cebolla 20, panela 90, tostada 30, aguacate 30
n62 Sopa de verduras con panela: zanahoria 50, calabacita 60, chayote 60, ejotes 30, jitomate 50, elote 80, panela 90, tortilla 30, aceite 5
n63 Sopa de lentejas con jamón: lentejas 180, zanahoria 50, calabacita 50, jitomate 50, cebolla 20, jamón 80, aceite 5
n64 Sopa de frijol con panela: frijoles 150, jitomate 80, cebolla 20, panela 80, tortilla 30, aguacate 30
n65 Crema de elote con rajas: leche 200, elote 120, chile poblano 80, cebolla 20, panela 50, aceite 5
n66 Crema de calabacita con panela: calabacita 200, leche 150, papa 80, cebolla 20, panela 60, pan integral 30, aceite 5
n67 Tostadas de requesón con jitomate [ensalada]: tostada 30, requesón 90, jitomate 80, espinaca 30, cebolla 20, aguacate 20
n68 Licuado verde con yogurt y avena: yogurt 250, espinaca 40, pepino 100, apio 40, piña 80, avena 35, chía 10

# Colación | Yogurt
k01 Parfait de yogurt con fresa y granola: yogurt 180, fresa 150, granola 20, almendra 10
k02 Yogurt con plátano y crema de cacahuate: yogurt 180, plátano 60, avena 20, crema de cacahuate 10
k03 Yogurt con mango y amaranto: yogurt 180, mango 100, amaranto 20, nuez 10
k04 Yogurt con papaya y chía: yogurt 180, papaya 140, granola 20, chía 10
k05 Yogurt con manzana, canela y nuez: yogurt 180, manzana 110, avena 20, nuez 10
k06 Yogurt con piña y coco: yogurt 180, piña 120, granola 20, coco 15
k07 Yogurt con durazno y almendra: yogurt 180, durazno 150, granola 20, almendra 10
k08 Yogurt con moras y nuez: yogurt 180, mora azul 100, granola 20, nuez 10
k09 Yogurt con guayaba y amaranto: yogurt 180, guayaba 90, amaranto 20, pepita 10
k10 Yogurt con kiwi y chía: yogurt 180, kiwi 100, granola 20, chía 10
k11 Yogurt con uvas y cacahuate: yogurt 180, uvas 85, amaranto 20, cacahuate 10
k12 Yogurt con pera y almendra: yogurt 180, pera 100, avena 20, almendra 10
k13 Bionico con yogurt: yogurt natural 180, papaya 60, melón 60, manzana 40, granola 20, coco 10, pasas 5
k14 Paletas heladas de yogurt con kiwi y fresa [fruta]: yogurt 180, kiwi 50, fresa 80, amaranto 20, almendra 10
k15 Paletas heladas de yogurt con mango y coco [fruta]: yogurt 180, mango 100, granola 20, coco 15
k16 Yogurt helado con plátano y cacao: yogurt 180, plátano 60, cacao 5, granola 20, cacahuate 10
k17 Manzana con dip de yogurt y cacahuate: manzana 110, yogurt 150, crema de cacahuate 10, granola 20

# Colación | Licuados y batidos
k20 Licuado de plátano con avena: leche 250, plátano 60, avena 20, nuez 10
k21 Licuado de fresa con amaranto: leche 250, fresa 150, amaranto 20, almendra 10
k22 Licuado de papaya con chía: leche 250, papaya 140, avena 20, chía 10
k23 Licuado de mango con yogurt: yogurt 150, leche 100, mango 100, avena 20, nuez 10
k24 Licuado de manzana con canela: leche 250, manzana 110, avena 20, nuez 10
k25 Licuado de guayaba con almendra: leche 250, guayaba 90, avena 20, almendra 10
k26 Licuado de durazno con yogurt: yogurt 150, leche 100, durazno 150, avena 20, almendra 10
k27 Licuado de melón con amaranto: leche 250, melón 160, amaranto 20, pepita 10
k28 Licuado de cacao con plátano: leche 250, plátano 60, cacao 5, avena 20, crema de cacahuate 10
k29 Licuado verde de piña con espinaca: yogurt 180, piña 120, espinaca 30, pepino 50, avena 20, chía 10
k30 Batido de proteína con plátano y avena: proteína 25, leche 150, plátano 60, avena 20, crema de cacahuate 10
k31 Batido de proteína con fresa: proteína 25, leche 150, fresa 150, avena 20, almendra 10
k32 Batido de proteína con cacao y plátano: proteína 25, leche 150, plátano 60, cacao 5, avena 20, nuez 10
k33 Batido de proteína con mango y coco: proteína 25, leche 150, mango 100, avena 20, coco 15
k34 Frappé de café con proteína y plátano [batido]: proteína 25, leche 150, plátano 60, avena 20, almendra 10
k35 Batido de moras con kéfir: kéfir 250, mora azul 100, avena 20, nuez 10

# Colación | Fruta, queso y pan
k40 Panela con uvas y galletas saladas: panela 70, uvas 85, galletas saladas 15, nuez 10
k41 Cottage con durazno y amaranto: cottage 130, durazno 150, amaranto 20, almendra 10
k42 Pan tostado con requesón y fresa [fruta]: pan integral 30, requesón 70, fresa 150, nuez 10
k43 Pan tostado con crema de cacahuate y plátano [fruta]: pan integral 30, crema de cacahuate 15, plátano 60, leche 200
k44 Rollitos de jamón con panela y fruta: jamón 60, panela 40, aguacate 20, galletas saladas 15, mandarina 120
k45 Medio sándwich de jamón con fruta: pan integral 30, jamón 50, panela 20, aguacate 20, jitomate 30, manzana 110
k46 Quesadilla con fruta: tortilla 30, oaxaca 40, aguacate 20, papaya 140
k47 Tostadas de panela y aguacate con fruta [fruta]: tostada 15, panela 70, aguacate 30, jitomate 30, naranja 130
k48 Huevo cocido con galletas y fruta: huevo 100, galletas saladas 15, cacahuate 10, mandarina 120
k49 Atún con galletas saladas y fruta: atún 80, galletas saladas 15, mayonesa light 10, jitomate 30, naranja 130
k50 Amaranto con leche y plátano [avena]: amaranto 25, leche 250, plátano 60, almendra 10

# Colación | Ligeras
k60 Jícama, pepino y naranja con chile y cacahuates: jícama 100, pepino 80, naranja 130, cacahuate 15
k61 Esquites con queso fresco [ensalada]: elote 120, queso fresco 30, mayonesa light 10
k62 Manzana con crema de cacahuate: manzana 110, crema de cacahuate 15
`;

  // Nombre corto -> alimento. Los suyos llevan solo con qué buscarlos; los nuevos, todo lo que se guarda en su base.
  const alimentos = {}, menus = [], errores = [];
  Object.entries(SUYOS).forEach(([category, lista]) => Object.entries(lista).forEach(([corto, [id, name]]) => { alimentos[corto] = { id, name, category }; }));
  Object.entries(NUEVOS).forEach(([corto, [id, name, category, kcal, protein, carbs, fat, portion_g, household_measure, household_measure_g, fuente, vitaminas]]) => {
    const micros = {};
    (vitaminas || '').split(' ').forEach((v, i) => { if (v && v !== '-') micros[VITAMINAS[i]] = +v; });
    alimentos[corto] = { id, name, category, kcal, protein, carbs, fat, base_unit: 'g', portion_g, household_measure, household_measure_g, micros: vitaminas ? micros : null, fuente, nuevo: true };
  });
  let slot = '', familia = '';
  RECETAS.split('\n').forEach(linea => {
    linea = linea.trim();
    if (!linea) return;
    if (linea[0] === '#') {
      [slot, familia] = linea.slice(1).split('|').map(t => t.trim());
      return;
    }
    const m = linea.match(/^(\w+) ([^:[]+?)(?: \[(\w+)\])?: (.+)$/);
    if (!m) return errores.push(linea);
    menus.push({
      id: 'mx_' + m[1], name: m[2], slot, familia, foto: m[3] || null,
      items: m[4].split(', ').map(t => {
        const corte = t.lastIndexOf(' '), alimento = t.slice(0, corte);
        if (!alimentos[alimento]) errores.push(m[1] + ': ' + alimento);
        return { alimento, qty: +t.slice(corte + 1) };
      })
    });
  });
  if (errores.length) console.error('[menús mexicanos] renglones que no se entendieron:', errores);

  window.CB_MENUS_MX = { alimentos, menus };
})();
