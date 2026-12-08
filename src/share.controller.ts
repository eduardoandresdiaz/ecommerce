import { Controller, Get, HttpStatus, Param, Req, Res } from '@nestjs/common';
import { Response } from 'express';
import { Request } from 'express';
import { fetch } from 'undici';
import {
  getProductIdFromShareKey,
  getProductShareUrl,
} from './utils/product-share-link';
import { ProductsService } from './products/products.service';

@Controller('productos/share')
export class ShareController {
  constructor(private readonly productsService: ProductsService) {}

  @Get(':shareKey')
  async proxyHtml(
    @Param('shareKey') shareKey: string,
    @Req() request: Request,
    @Res() res: Response,
  ) {
    const id = getProductIdFromShareKey(shareKey);
    if (!id) {
      return res
        .status(400)
        .send('Identificador de producto inválido');
    }

    if (shareKey === id) {
      const product = await this.productsService.getProductById(id);
      return res.redirect(
        HttpStatus.MOVED_PERMANENTLY,
        getProductShareUrl(product.name, id),
      );
    }

    try {
      const userAgent = request.get('user-agent');
      const response = await fetch(
        `https://ecommerce-9558.onrender.com/products/share/${encodeURIComponent(id)}`,
        userAgent ? { headers: { 'user-agent': userAgent } } : undefined,
      );

      const html = await response.text();

      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      return res.status(response.status).send(html);
    } catch (err: unknown) {
      const errorMessage = (err as Error).message ?? 'Error desconocido';
      console.error('Error al obtener HTML remoto:', errorMessage);
      return res
        .status(500)
        .send(`Error al obtener el HTML del producto: ${errorMessage}`);
    }
  }
}
