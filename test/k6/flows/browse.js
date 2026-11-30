// Jornada 1 – Visitante navegando no catálogo (sem login).
import { group } from 'k6';
import { searches } from '../lib/data.js';
import { randomItem, randomInt } from '../lib/data-generator.js';
import { thinkTime } from '../lib/think-time.js';
import { listCategories, listProducts, searchProducts, getProduct, getStock } from '../requests/catalog.js';

export function browseCatalog(data) {
  // Massa de dados vinda do arquivo externo (SharedArray)
  const search = randomItem(searches);

  group('Navegação no catálogo', () => {
    listCategories();
    thinkTime();

    const products = listProducts({
      category: randomItem(data.categories), // dado vindo do setup()
      page: randomInt(1, 3),
      limit: 20,
    });
    thinkTime();

    searchProducts(search);
    thinkTime();

    // Reaproveita o id de um produto retornado na listagem anterior
    const productId = products.length ? randomItem(products).id : randomItem(data.productIds);
    getProduct(productId);
    getStock(productId);
    thinkTime();
  });
}
