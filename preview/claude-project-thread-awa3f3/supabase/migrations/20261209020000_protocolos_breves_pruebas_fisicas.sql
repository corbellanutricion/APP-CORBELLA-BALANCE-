-- Reescribe "protocol" de cada prueba como instrucción breve y directa para
-- el ATLETA (segunda persona, imperativo), no como nota metodológica para
-- el coach. Antes algunas filas (yoyo_ir2, mas) ni siquiera describían cómo
-- hacer la prueba, solo por qué se eligió esa prueba sobre otras.
update public.fitness_tests set protocol = v.protocol
from (values
  ('antropometria_alcance', 'Brazos en cruz, mide de punta de dedo a punta de dedo.'),
  ('map_10x6s', '10 sprints de 6s en bici, descansa 30s entre cada uno. Máximo esfuerzo en cada uno.'),
  ('rsa_12x20m', '12 sprints de 20m, sales cada 20s. Máximo esfuerzo en cada repetición.'),
  ('test_3min_bici', '3 minutos al máximo esfuerzo posible en bici estática.'),
  ('yoyo_ir2', 'Corre ida y vuelta entre las líneas al ritmo del audio. Para cuando no alcances el ritmo 2 veces seguidas.'),
  ('mas', 'Corre al ritmo que marque el protocolo (pista o audio) hasta que ya no puedas mantenerlo.'),
  ('imtp', 'Jala una barra fija lo más fuerte posible desde medio sentadilla, sin mover las piernas.'),
  ('1rm_sentadilla', 'Carga máxima con la que completas 1 repetición con buena técnica.'),
  ('1rm_press_banca', 'Carga máxima con la que completas 1 repetición con buena técnica.'),
  ('sentadilla_3rm', 'Carga máxima con la que completas 3 repeticiones seguidas con buena técnica.'),
  ('press_banca_3rm', 'Carga máxima con la que completas 3 repeticiones seguidas con buena técnica.'),
  ('sentadilla_bulgara_8_12rm', 'Una pierna atrás apoyada en un banco. Carga con la que fallas entre 8 y 12 repeticiones por pierna.'),
  ('cmj', 'Desde parado, baja y salta lo más alto posible. Puedes ayudarte con los brazos.'),
  ('rsi_drop_jump', 'Baja de una caja de 40cm y, al tocar el piso, salta lo más rápido y alto posible.'),
  ('sentadilla_salto_carga_0', 'Salta con la barra vacía, lo más explosivo posible.'),
  ('sentadilla_salto_carga_50', 'Salta con una carga del 50% de tu peso corporal, lo más explosivo posible.'),
  ('sentadilla_salto_carga_100', 'Salta con una carga igual a tu peso corporal, lo más explosivo posible.'),
  ('lanzamiento_banca_carga_0', 'Lanza la barra sin peso hacia arriba desde el pecho, lo más rápido posible.'),
  ('lanzamiento_banca_carga_50', 'Lanza la barra con 50% de tu peso corporal, lo más rápido posible.'),
  ('lanzamiento_banca_carga_100', 'Lanza la barra con el 100% de tu peso corporal, lo más rápido posible.'),
  ('sprint_10m', 'Sal desde parado y corre al máximo 10 metros.'),
  ('sprint_20m', 'Sal desde parado y corre al máximo 20 metros.')
) as v(id, protocol)
where public.fitness_tests.id = v.id;
