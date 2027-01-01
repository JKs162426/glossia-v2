-- Deck names in Spanish, for learners who learn from Spanish. `name` stays
-- the English one; a deck without a Spanish name shows it (categoryModel.js).
ALTER TABLE categories ADD COLUMN name_es VARCHAR(50) NULL DEFAULT NULL;

UPDATE categories SET name_es = CASE name
  WHEN 'Greetings' THEN 'Saludos'
  WHEN 'Food' THEN 'Comida'
  WHEN 'Animals' THEN 'Animales'
  WHEN 'Clothes' THEN 'Ropa'
  WHEN 'Family' THEN 'Familia'
  WHEN 'Colors' THEN 'Colores'
  WHEN 'Numbers' THEN 'Números'
  WHEN 'Body' THEN 'Cuerpo'
  WHEN 'House' THEN 'Casa'
  WHEN 'Transport' THEN 'Transporte'
END;
