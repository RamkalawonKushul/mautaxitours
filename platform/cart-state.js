/* MauTaxi single persistent cart state shared by every page on this origin. */
(function(){
  'use strict';
  const KEY='mautaxi_cart_v2';
  function normalise(value){
    if(!Array.isArray(value)) return [];
    return value.filter(item=>item&&item.id!==undefined&&item.id!==null).map(item=>({...item,qty:1}));
  }
  function load(){
    try{return normalise(JSON.parse(localStorage.getItem(KEY)||'[]'))}
    catch(error){console.warn('MauTaxi cart could not be read; starting with an empty cart.',error);return []}
  }
  function save(items){
    const clean=normalise(items);
    localStorage.setItem(KEY,JSON.stringify(clean));
    localStorage.setItem(KEY+'_updated',String(Date.now()));
    return clean;
  }
  window.MAUTAXI_CART_STATE=Object.freeze({key:KEY,load,save});
})();