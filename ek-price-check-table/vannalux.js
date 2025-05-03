function vannalux() {
  return {

  regexStr: '<div class="us-price-new">(.*?)грн</div>',

  htmlStr: `
						<div class="us-product-info order-1">
							<ul class="us-product-info-list list-unstyled">
																<li class="us-product-info-item us-product-info-item-manufacturer">Производитель: <a href="https://vannalux.com.ua/artel-plast" class="us-product-link us-product-info-item-link">Artel Plast</a></li>
																																<li class="us-product-info-item us-product-info-item-sku">Артикул:  <span class="us-product-info-code">APR-013-17</span></li>
																								<li class="us-product-info-item us-product-info-item-stock">Наличие: <span class="us-product-info-is">В наличии</span></li>
							</ul>
														<div class="us-price-block d-flex align-items-center">
																<div class="us-price-old">4 299.00 грн</div>
								<div class="us-price-new">3 699.00 грн</div>
																							</div>
																																																	  <div class="us-product-one-click">
    <form action="javascript:;" id="oct_purchase_byoneclick_form_product" method="post">
      <div class="us-product-one-click-top d-flex align-items-center">
        <div class="us-product-one-click-icon">
          <i class="fas fa-mobile-alt"></i>
        </div>
        <div class="us-product-one-click-info">
          <div class="us-product-attr-title">Купить в один клик</div>
          <div class="us-product-one-click-text">Введите номер телефона и мы перезвоним</div>
        </div>
      </div>
      <div class="us-product-one-click-bottom">
        <div class="input-group">
          <input type="tel" name="telephone" placeholder="Номер телефона" id="one_click_input" class="one_click_input form-control">
                      <input type="hidden" name="product_id" value="2813"/>
                    <input type="hidden" name="oct_byoneclick" value="1"/>
                    <span class="input-group-btn">
            <button class="us-module-btn us-product-one-click-btn" type="button">Купить</button>  
  `
  }  
}
