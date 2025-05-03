function dush() {
  return {

  regexStr: '<span class="price-new">(\\d+)грн', // not working with fetched html

  htmlStr: `
<div class="col-sm-7 col-lg-5 product_page-right">
				<div class="general_info product-info">
					<h1 class="product-title">Акриловий умивальник на пральну машину Redokss San APR 013-17 60х60х9,5</h1>

                    <!-- --------------------------------APL------------------------------------------------- -->
                    
                    <!-- -------------------------------END APL----------------------------------------------------- -->

                    <!--                //-------------------------------sales-------------------------------->
                                        <!--                    //------------------------end sales---------------------------------->

<!--					-->
					

					<!-- Prodyuct rating status -->
					<div class="rating-section product-rating-status">
												<div class="rating">
                            <div class="r-stars">
                                                                                                        <span class="fa fa-stack"><i class="fa material-design-bookmark45 fa-stack-1x"></i><i class="fa material-design-bookmark45 fa-stack-1x"></i></span>
                                                                                                                                            <span class="fa fa-stack"><i class="fa material-design-bookmark45 fa-stack-1x"></i><i class="fa material-design-bookmark45 fa-stack-1x"></i></span>
                                                                                                                                            <span class="fa fa-stack"><i class="fa material-design-bookmark45 fa-stack-1x"></i><i class="fa material-design-bookmark45 fa-stack-1x"></i></span>
                                                                                                                                            <span class="fa fa-stack"><i class="fa material-design-bookmark45 fa-stack-1x"></i><i class="fa material-design-bookmark45 fa-stack-1x"></i></span>
                                                                                                                                            <span class="fa fa-stack"><i class="fa material-design-bookmark45 fa-stack-1x"></i><i class="fa material-design-bookmark45 fa-stack-1x"></i></span>
                                                                                                </div>
                            <div class="r-buttons">
							<a onclick="document.getElementById('tab-review').scrollIntoView();">3 оглядів</a> / <a onclick="document.getElementById('tab-review').scrollIntoView();">Написати огляд</a>
                            </div>

						</div>
											</div>

										<div class="price-section">
						<span class="price-new">
						<span></span>
						</span>

												<span class="price-new">
						4280грн</span>
						
                        

						
						<div class="reward-block">
																				</div>
					</div>
                    
					<ul class="list-unstyled product-section">
												<li>Виробник: <a href="https://dush.com.ua/ua/redokss-san.html">
                                <span>Redokss San</span></a></li>
												<li>Код товару:                            <span>36415</span></li>
						                        						    <li>Наявність: В наявності</li>
                        					</ul>
				</div>  
  `
  }
}