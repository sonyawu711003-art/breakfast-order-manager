// Read ruled order sheets by cell position. Never infer a date from a blank cell.
'use strict';
function gridRules(gray,w,h,vertical){
 const length=vertical?w:h,span=vertical?h:w,stride=vertical?1:w;
 const lines=[0];let peak=-1,best=0;
 for(let i=1;i<length-1;i++){
  let edges=0;
  for(let j=0;j<span;j++){
   const k=vertical?j*w+i:i*w+j;
   if(Math.abs(gray[k]-(gray[k-stride]+gray[k+stride])/2)>14)edges++;
  }
  if(edges/span>.56){if(edges>best){peak=i;best=edges}}
  else if(best){if(peak-lines.at(-1)>5)lines.push(peak);peak=-1;best=0}
 }
 if(length-1-lines.at(-1)>5)lines.push(length-1);else lines[lines.length-1]=length-1;
 return lines;
}
function gridInk(gray,w,x0,y0,x1,y1,header){
 const hist=new Uint32Array(256);
 for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++)hist[gray[y*w+x]]++;
 let sum=0,bg=255;
 for(let i=0;i<256;i++){sum+=hist[i];if(sum>=(x1-x0)*(y1-y0)*.72){bg=i;break}}
 const threshold=bg-55;let left=x1,right=x0,top=y1,bottom=y0;
 let gap=0;
 for(let y=y0;y<y1;y++){
  let ink=0;for(let x=x0;x<x1;x++)if(gray[y*w+x]<threshold){
   left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=y;ink++;
  }
  if(header&&bottom>top&&!ink&&++gap>=2)break;
  if(ink)gap=0;
 }
 if(right<left||bottom<top)return null;
 return {left,right,top,bottom,threshold};
}
// Normalized 10 x 12 stroke samples of individual printed glyphs.
const gridAlphabet = [
 ['培','dXaDdXV5h3V1dXV1gnWHipCKiX11dYJ1iI+KjZN9dXWDdXWDeYd1dXyRnpt2g4GDdXV1dYN3iYqKiYl/dXWDdXV1dXV1dXV1g3WEnp2elXV1dYR1gnV1dY91dXuQiYR2dXWQdXyHhnWDioqKknV1dXV1g3Z1dZF1'],
 ['根','dXV1dXV1dXV1dXV1gnV/i4mJlXV1dYJ1f3l1dY91fJGdnIqdnZ2adXV1hXV/eHV1jnV1d5WEgIqJiZR1dX6NgoSKiYmHdXyLgnWAeYB6fYGCg4F1f3d5jJF1dXWDdYB3dYl1dXV1gnWAeYCBh3V1dYF1g5eDdXWG'],
 ['鮪','cXGBcXFxdX1xcXF1hpB6hImHhHxyfHeIdYeMhIR8f5OYl4aCgnFxcXF+gnGBkpeYlnNxgYyFhoF+cYZzcYCNhYSBioSOc3F+gnGAfn5xhnRxgpeXh4B/cYNzcXd6enmFiYWOc3V/goiDg3dxhXN9fn6TeXpxkZZx'],
 ['魚','dHR0dHR0dHR0dHR0d5OHhoR0dHR0dH+GhouNdHR0dIJ9dHSHgHR0dIGPmJiZmJeXhnR0e4uGioqGiIR0dHuLhoqKhoiFdHR8fXR7fXR4g3R0e5mYmJiYl4V0dHV4eXp8e3t5dHR7eHmCgIF7iXaDg3R0gHiAdHuD'],
 ['捲','dXWCdYZ1fnd8fnV1gnV7e4J7g3V8ho+Dho2PjYh5dXWCdXWChXV1dXV1gXV1goB1dXV1dY97iZCIj4h8fIeRd318dYJ1dXV1gnibm5yZmHh1dYKOhnV1g3WEdXWCdYZ2f4N1e3V1gXWGdXV1eIJ8kIV1f5ucnJx4'],
 ['帕','cHCDcHBwdH9wcHOJkoZ6h5CMgnZ2mJKPg5CJiYx7dpKEgYCBcHCEe3aShIGBgXBwhXt2koSCgZCJiY18dpKEgYGQiYmNfHaRhYGAgHBwhn12j4SWhYBwcIR7cHCEcHCBcHCFfHBwhHBwkImJjXtwcIRwcIBwcIN6'],
 ['帕','c3OFc3NzfH1zc3WKk4d8iJGNg3h4kIWDg4Jzc4Z8eJKFgoKCc3OFfniQhoKCgnNzhn14k4ODgp6goZR+eJGGgoKCc3OFfXeRhYyEgnNzhn1zc4Vzc4Jzc4Z8c3OFc3OPiYqNfnNzhXNzj4mKjX1zc3Nzc3Nzc3Nz'],
 ['瑪','dHR0dHR0dHR0dHuIh4SLiJmIhHp7iJCEjIiZiH91dHSFfIV0lXR0dHR0hXyGdJV0dHR5iJCAioiZh351dHSFfIV0lnR0dHR0hHuPnJuclIB0dId7dHR0dIF9e4iHgoWDjoOAe3uAdIaCgYJ9gXl0dHR0dHR0j4R0'],
 ['瑪','c3Nzd4GIh4iEenqIh4OLiJmIhHpzc4V7kZ2dnIp2c3OFe4VzlXNzc3mIkH+KiJmHfnRzc4V6hXOWc3Nzc3OEe4qImYiDeXNzhXqBiIeIi35zgpt+hIWLgIB8e4BzhYKBgXyBeHNzc3x4enOBhHZzc3Nzc3Nzc3Nz'],
 ['森','c3Nzc3Nzc3Nzc3eLi4uOj4uLhHl3i4uPlqKOi4R5c3NzkId+lIpzc3Nzl3p3fnOJhHN3i4R5dnl+fnp4fIuSjoeGkZCIfHNzhHpzc46Fc3Nzc5CWfneYjHNzdYqHf32FfoJ/dX2FgXp5f3x+g3tzc4F5c3N9fnNz'],
 ['森','dHR0dHd5dHR0dHmPj4+Sk4+Oh3p0dHR8jKh8dHR0dHSIiIKAho19dHmOk3x6gHqGhXp0dIJ7dHSBgHR0fo+Zk4uJnZiLfnR0jYt6dpeMdHR0fpCHioWCiXl0f4iDfHqBfoCGfXx0g3x6dn6Ae3t0dHR0dHR0dHR0'],
 ['堡','dXV1dXV1dXV1dXV1g4OLhoaGhnh1dYOBgXV1dYN3dYKFhJaYmJiId3iRhXV1e4B1dXV6dYWGhoqKhoV9dXWEdX1+foB1dXV1hZeGe4F2kIB1dXV1d4F1dXV1dYGGhoiMhoZ9dXV1dXV4gHV1dXWBmJeYmJeXl5eG'],
 ['堡','c3N8fYeIiIh/dXNzhYSOiIiIiHdzc4aBgXNzc4R3dYyHfIeMj4h/dXyEiIeIjI6Ih31zc4Vzc3x9c3Nzc3OGiId9gIKEenNzfYh/fnp0hHpzkp2dnpybnIdzc3Nzc3eBc3Nzc3qIiIiKjoiIh31zc3Nzc3Nzc3Nz'],
 ['子','eHh4eHh4eHh4eHh6kJGRkZGRf3h4epCRkZGRnn94eHh4eHh4iYV4eHh4eHh4mpR4eHh4eHh4foN4eHh4gY6RkZSWkJGRhHh4eHh+g3h4eHh4eHh4fYN4eHh4eHh4eH2DeHh4eHh4eHh+gnh4eHh4eHinq4B4eHh4'],
 ['醬','cHtxhHB5hXBwcHB9gYR9iYuAkHhwd4GEg4GAfYJydISRhnB5ioF/cHBzfIOIkpGRkYBzfXSEcX52gnxweYaBi4GHh5CFeHBwcHB7fHxwcHBwdpKSkpKSkYpwcHaEioaHh4GJcHB2hIGBgYGBiXBwdpGRkpGRkYpw'],
 ['杏','dnZ2dnt+dnZ2dn2HioqMjomJiX99h4qKlY6JiYl/dnZ2eYqdi3Z2dnZ2gZV5f4WQdnZ9hYN2en92e4p+fYN2dnp/dnZ3fnZ2l5yenZ2ddnZ2doN2dnZ2g3Z2dnaCdnZ2doJ3dnZ2jomJioqQdnZ2doJ2dnZ2gnZ2'],
 ['鮑','cXGCcXFxjXFxcXF1ho17e46FgXdyfHWIdH2FhYh9f4+am41/cXF+fHF+fHiGmpuMf3xxf4uIh4Jxf399cYCLi4aIhoWAfHF+fHSDgnFxfXpxf5uai4JxhIh0c3l4fnmCcXF2d3eBgYyBg3FxfoB9foKGdIeam455'],
 ['菇','c3N3gnNzkHVzc36Ii5CDg5eLiH5+iIuQg4OZioh+c3eDc3Nze31zc3ODeYJ0c3t9c3N+lIuMgImOjYh9c411gHNzfHxzc3eHe31znZ+fj3l/lYF2c4Fzc4J5c3aTfnOBc3OBeXSIg4h7j4mJiXqGeXNzc4Jzc4F5'],
 ['鮮','dHR9dHR9enR/d3R0joh9f4N7hXd0e3p7gXR0dHR0fY6Jl4KEiJGIfHyOjYuIdHSFdHR1ipydkXR0hXR0doR+eoKAiJGHeHaHjYuJdHSFdHR0dHR0dJucnJuGdYODk4N0dIZ0dHmEgY2GdXSEdHSChYaEenR0hnR0'],
 ['蝦','cHCEcHiIgYKHeHBwhHCBiomCiX56kZ6cgXWAcHZ+eoWEjoKKioKKf3qFhI6BiIGCiHh6hYOPgXFwcHBwdYGShoGHhZCNfXBwhoGAcXOAhHdwcIaNgZ6Ki5FwcHKRjodxc46DcHmDh4eMdoCDhXtwcHBwcHBwcHBw'],
 ['沙','d4V2dnZ7g3Z2dneGiXZ2gpB2dnZ2dop3j4KQi3x2foZ2douCkHaZg36Pg3iJgpB2fIp2doqMfoOSdnZ2dnZ+jHaCkHujdnZ2hnZ2gpGLnXZ2fYR2dnZ4onZ2eYt2dnuXl312doGIdoySkYJ2dnZ2dnZ2dnZ2dnZ2'],
 ['沙','dnZ2dnZ2dnZ2dnaFiHZ2gZB2dnZ2dpJ2goKQgHh2dnZ2douCkHaUeoeVdnaKgY92lI12fouDg4KRdn19dnZ/lnqCj3Z9dnZ2hHZ2gpOAlHd2dod2doCVk352doN8dnZ7lZJ2dnmKdnZ7lZR9dnaFhXafoXZ2dnZ2'],
 ['拉','dnaDdnZ6hXZ2dnZ2g3Z2dn97dnaGmp6bkZ6dn56KdnaDdoB9dnaQenZ2hHZ7gHZ2kXh2dpGdf4h2eJR2fYeKdnaFe3yJdnZ2hHZ2g35/f3Z2doR2doSDhHZ2dnaDdnaGhYV2dneBiXqKkpKRioN2dnZ2dnZ2dnZ2'],
 ['海','dX11dX51dXV1dXV/fnWGdXV1dXV1dYd4np6enZ6Fen15iYSKiYmFdXqEfnuLk5SJlHV1dYJ1g3eGepF1dXV5jJCTjYqVf3V1fHuAhoR4jnV1dYKFd3V/fIp1doF2hImKiouSfXyDdXV1d4GLfnV1dXV1dXV1dXV1'],
 ['味','dnZ2dnZ2fHZ2dnmDiIN2doN2dnZ9hXiMjZ2cm5x+fYZ3jHZ2g3Z2dn2Gd4x2doJ2dnZ9hXiNl52cm5yIfYZ3jXZ9jX52dn2Gd412gomAdnZ+kZuQgHyCfYJ2eX53h4R2g3aEgnZ2dnx6doN2dn92dnZ2dnZ2dnZ2'],
 ['小','eHh4eHqEeHh4eHh4eHh8kHh4eHh4eHh4fJB4eHh4eHiWeHyPeJ14eHh4l3h9jniTf3h4fY54fY54fY54eKB/eHyPeHiUf3yieHh8j3h4koqUeHh4e454eJubeHh4eHyPeHh4eHh4eJeijHh4eHh4eHh4eHh4eHh4'],
 ['小','eXl5eXl5eXl5eXl5eXl7jXl5eXl5eXl5e4x5eXl5eXmPeXyMeZt5eXl5lXl8jHmVeXl5fI55fIt5g4h5eYiHeXyLeXuOeXmieXl8jHl5kIN/lnl5fIx5eY2LhHl5eXyMeXmIiHl5eXl8jHl5eXl5eXmsu4d5eXl5'],
 ['漢','dYV0dHt0dH50dHWJgoyUi4yWiH10dIN0g3R0h3R0fXl0dH+VkIV0dH2KeYSMlZCLf3R0dISDeoR8dIN0dHR0hIyUkIt/dHR0e4yMlJCMhXl0d310dIN0dHR0dot5jIyYlaGLf318eoyLgH2LioB0dHR0dHR0dHR0'],
 ['漢','c3Nzc3Nzc3Nzc3SDfYWLhYaNgnpzdoOFi4WGjIJ6c3Nzc4SYl41zc4F8c3Nzf3lzc3NzgH6FiIyIhYJzc3N5hYiMiIWCc3Nzc3NzgHlzc3Nzc36Xl5iXl417c4F7hoWLhYWEfHWFd4aFjoyVhHx9c32XlnNzdZSF'],
 ['芋','eHh6j3h4fn54eH6IjJeIhY+Oi4F4eHmDeHh7e3h4eIafn5+fn56XeHh4eHh6hXh4eHh4eHh4eoV4eHh4foiLi42Ri4uKgXh4eHh6hXh4eHh4eHh4eoZ4eHh4eHh4eHqFeHh4eHh4eHh6hHh4eHh4eHmen4F4eHh4'],
 ['頭','c3Nzc3Nzc3Nzc3qEh4eAh4iNh3xzc3Nzc3N4fHNzd4ucnIOTnZ2beHaEc3aBhXlzgnl3hXN3goyLiI94d4iHioKMi4ePeHWEc3x/hXpzgHlzgXeKeYR5c4N5c3h/loCFkoiHdnN1j5WAg4V9fHOBlXNzf31zc4OC'],
 ['流','dHR0dHR0dHR0dHeEfnR0iIl0dHR0eYeLjpmXjo1+dHR0dHSLdHR0dIaPdHSBeXSFdHR0gIWFnI6Nkpl4dHSAhY6OjY2Nf3R0dHSFhoaIdHR0dId0hYaGiXR0dH97eISGhol0dHeFdY5+hYWKdHSBgY11dIaGjKaN'],
 ['肉','c3Nzc3OJdHNzc3SAi4yNlIuLi3l0iIuMk4yLi5R/doVzc42WfnOEgHWEc3aKf5RzgoB1hIGMdn11jIV/dYR/c3iAc36Ef3WGc3OIk3tzhIB0g3NzjoOVc4Z/dYSBi3ZzeYWEf3SEf3Nzc3N8hH91g3Nzc3N8pKN3'],
 ['鬆','cnJycnJycnJycnJ5iIWGf4WEhnRyeYiFhnuFgoZ1cnp4cnKEl5NycoSXmJmZfHJyf4J3hI2Fin6DhIByd4GMiYaFiYdycoCTmZmIf3V5hnJycoaRdnyDc451c3uHf4J8gXlze3qBf3h3gHp5g3Jycn95dJiZmHl/'],
 ['韓','c3Nzc3Nzc3Nzc3eEioSAg4yFe3N3hIqEgISNhINzc3N+c3aUlZWVhnSTlZWDc3Nzc3N0kISJgoiEhIN4dJCEiYGIhIODeHSUlZWEc3N+c3Nzc39zeJWVlZGAeYOKhH2Hg4mEfHNzfnNzg4OJhHxzc35zc3NzfnNz'],
 ['式','d3d3d3d3d3d3d3d3d3d3foSAgXh3d3d3d32Ed394hZ6dnp2dnp6dind3d3d3eop3d3d3hYqKioKLd3d3d4WKkoqBkHd3d3d3eYV3d493d3d3d3eFd3eTeXd3d3eDkYmDgYGCg3eJioqAd3iIhIN3d3d3d3d3iId3'],
 ['吐','dXV1dXV1hHx1dX2Viop8dYR8dXV9inWEfHWEfHV1fYl1g3x1hHx1dX2LdYSLn5+fnId8inWEfXWDfHV1fYp1hHx1hXx1dXyKdYN8dYN8dXV9i3WDe3WDfHV1fZSKinx1hXx1dXl/dXx4dYR8dXV1dXV3ip+en5+L'],
 ['司','dnZ2dnZ2dnZ2dn2JioqKioqKiXx2dnZ2dnZ2doN8ep6enp6enoeDfHZ2dnZ2dnZ2g3x2eomKioqDdoN8dn2PioqMkXaEfHZ+gHZ2eY92hHx2fIB2dnqSdoR8dnqKioqKhHaEfHZ2dnZ2dnZ2g3x2dnZ2dnaRnY15'],
 ['杜','d3eGd3d3gn53d3d3hXd3d4J9d3d+iJOMgXeCfXd3d3eMd3d3gn13d3d3l4iJoKCgoIF3eo6HgHeCfXd3d4GIeYN3gn13d3+FhXd3d4N9d3eCgoZ3d3eCfXd3d3eFd3d3gX13d3d3hXd3d4F9d3d3d4Z3lqCgoKCL'],
 ['拜','dnZ5mId2dnZ2dnuDi3Z4h4eMh312doJ2dnZ3gHZ2dnaBdneYmJiYfn+QmJiJdnaAdnZ2doJ2doeHjId6dnaCdnaHiIyHeoWWmJiNdnaAdnZ2doR2fJeYmJiGdnaDdnZ2doB2dnZ6gHZ2dneAdnaAiHZ2dnZ4gHZ2'],
 ['巧','dnZ2dnZ2dnZ2dnZ2dnZ+jYyMjYF7hoyMh5GWjI2BdnaLdnaFhXZ2dnZ2iXZ2hHx2dnZ2dop2fJOMjY16dnaKdn2MjI2Ye3Z2inZ2dnZ2jHp2dol2hXZ2dph4dn6UjHl2dnaVdn6Nh3Z2dnZ3k3Z2dnZ2do2io4V2'],
 ['克','d3d3d3d3d3d3d3d3d3d7gHd3d3d8houKjI+Ki4l/d3d3d3qAd3d3d3d3d3d6gHd3d3d3fY+KioqLjIR3d36Ad3d3d3qEd3d9np6en56ehXd3d3d+gIN3d3d3d3d5jniEd3eChHd3hYR3hHh3hoaFmX13d4KenpSA'],
 ['力','eXl5eXl5eXl5eXl5eXl9gnl5eXl5eXl5f4J5eXl5eqChoaGgoKGQfHl5eXmBf3l5iXx5eXl5hHt5eYl8eXl5eYZ5eXmIe3l5eXyHeXl5h3l5eXmLi3l5eYp5eXl+in55eXmHeXl5jIB5eXl7h3l9oHl5eYegoXt5'],
 ['麵','bm5ubm5ubm5ubnWCiYJ7goKJgHd1gomCeW51eG5uboV7fHqUlpaMeHKWhpCDgot+f3d0fYSEfoGQiH53d4N+fX+BjIB+eG5/jJN/gZWPfnhugnh4eIKKgH54doKCeW+LkYqFeHVui4BygYKCfHN8lnR5jJaWlpWC'],
 ['包','d3d3d3d3d3d3d3d3fH53d3d3d3d3d4eMioqKioR6d3qFd3d3d3eEfHeZd3d3d3d3g3x/d4+Kio+Cd4R6d3eHd3eBhXeEend3h3d3gIJ3hHd3d5ednZ2Dd4h3d3eHd3d3d4eDfXd3hnd3d3d3hIR3d5GdnZ2dnZOA'],
 ['牛','eXl5eXl5eXl5eXl5gHl5hXl5eXl5eYd5eYV5eXl5eXmanJycnJycf3l/f3l5hHl5eXl/hXl5eYV5eXl5f395eXmEeXl5eYaXnJybnJycnIt5eXl5eYV5eXl5eXl5eXmEeXl5eXl5eXl5hXl5eXl5eXl5eYV5eXl5'],
 ['奶','dXV1dXV1dXV1dXV1hoGEk42QenV1eX+WjIR5f3Z1jKGhm3uEeYF1dXWAeIt5hXmAdXV2hnWPd4N3go+CeoV1lnWEdXV9gHWJg411hHV1hIF1dZZ9eoB1dYV8dXaPj4Z3dXWPd3WBhYCKdXV1lXWIjHWGhHeMonp1'],
 ['奶','dXV1dXV1dXV1dXV2hn+Ek4uQeHV1foCUjIR1gHV1jKGhjnyEdYJ1dXWOeIR5hHWBdXV2lXWEd4N1go+Ceol1hnaEdXWEgHWfhIF1hHV1iIB1dZZ5e4B1dYV+dXaPhod3dXWEeHaMhYSKdXV2hnaIfXWMhHegoXl1'],
 ['芝','dnZ2lHZ2gHx2dn+IiZeHhI6MiYB/iIqYh4SOjImAdnZ3k4d6f3x2dnZ2dnZ3hHZ2dnZ2gImJiYmJkIt2dnZ2dnZ2dol8dnZ2dnZ2d4p4dnZ2dnZ2dpOJdnZ2dnZ3iYt9dnZ2dnZ7i5WKdnZ2dnaElXZ2hpycnZyG'],
 ['麻','c3Nzc4CCc3Nzc3OAjIqKioqKioBzfndze3NzenNzc3+NoaGUk6Gih3N+eHODc3OCc3NzgIF+h3+Dg490c4KAeYh/hIOOdHODgnWHgIOCkXN1g4N0h4KGg5J0eoR/c4eMhIKQc32BfnOEjYSCj4Bzc3NzgnNzgnNz'],
 ['麻','cHiMjJSWjI2NgHB+j4yNjYyNjYBwgHZwhXBwgnBwcH6DjJaEhJeNfHB+fHiGd3qEhHBwgn98in+EhJRwcIOBcoqAhYOTcXGEg3KKgoWDlHF3hYBwi4KEgpJwfIF+cIaQhYOPgnd3d3CDeXqDfoFwcHBwcHBwcHBw'],
 ['霜','cnJycnJycnJycnKAh4eJjIeHfnR1h4eHiYyHh4V7en5ycnV9cnKDgnqBco6Ig52Ig4Jycox6dIuHk4J1eIeOiICNh4eJeHJyh3JymZydjnlycpuOeYFycoR4eYuFenuNh4eJeXl5f3NyjYeHiXhycoBycoBycoN5'],
 ['貝','dnZ2dnZ2dnZ2dnZ8jIeHiIeJf3Z2e392dnZ2eX52dn2ampqampp+dnZ7f3Z2dnZ5f3Z2e4yIiIeHiX52dnyMiIiHh4l+dnZ7f3Z2dnZ5f3Z2e5mZmZmamn92dnZ8h3x6h3d2dnZ7iHx2eoeGfHaCj3Z2dnZ2domH'],
 ['貝','dXmKioqKiop6dXV8kIqKioqMgHV1fX51dXV1eH91dX2PioqKioyAdXV+gHV1dXV5gHV1e5+fn5+fn391dX2AdXV1dXmAdXV+joqKioqMgHV1dXWPhXV1dXV1dX2KfXV7iol9dX2Lg3V1dXWHiIB1dXV1dXV1dXV1'],
 ['果','dHR0dHR0dHR0dHSIlI2Pk46QgXR0hpSNkJSOkIB0dIaBdHiBdHiBdHSGgXR4gXR5gHR0fo2OkZSOjnp0fY2OjZCUjo2OgXR0dHmOj3R0dHR0dHSQiomMdHR0dH2Me3mBfIx6dH2Jg3R4gXSBi4F0dHR0en90dHR0'],
 ['果','dH2JiYmJiYl6dHSEjomKjomLf3R0gp2dnp6fnn10dIN/dHh/dHh+dHSDjomLj4mLfnR0dHR0eX90dHR0fImJi5OUiYmJf3R0dIKHiH50dHR0dIJ/eH+ChnR0fIWAdHd/dH+Hf3x+dHR4fnR0gn90dHR0dHR0dHR0'],
 ['絲','dHSDdHR0fH90dHR0g3R0doN0iHZ0d4F0fH2DeJN2dYV0fHuDfZt0dIOZoJJ0nZyIdHR0dIJ6fH6Ge5l+dHt/gIiTlYmKhYSZn4uGdHSDdHR0dHR0dIKBg4x0dYaGeoGDeIN8fHmGhXWJfXSDdH6DiIJ2dICWg3R0'],
 ['絨','dHSEdHR0f4V0dHR2hHR0dH95iHV0fYB+g4uQjZZ+d4R/jnR0f3x0dImgnnR0hHx7dHR0doZ3dIN5fpB4dH6GiIaShIOUdYObjpF3hXWNjXR0dHR0dYJ0mnV0d4SGkoB6dpF0d3qEhX+GdoOQdX2Dg3R0dIeGeKJ7'],
 ['藍','c3N0jHRze3lzc3uDhJCCf4iGhHtze4SQhHp7enNzc39zj3RzfnZzc3OClJSUeIeUlIRzgIOEiYKAc3Nzc4GDkYR5f4SEd3OClJSUgXNzc3Nzc3Nzc3Nzc3Nzc3mGhImIiYSJc3N5eXN+e350iHODk5SUlJSUlJSE'],
 ['莓','c3Nzi3Nzenpzc3qDhpSFgIqJhn16g4aThYCJiYZ9c3Nzc3Nzc3Nzc3Nzk5mZmZmahXNzc4FzgIN7eIZzeoONhoaTjomQfXNzgXNzc3N5gXNzdXtzin1zeoBzc3yJhoaTkIuNe3N4hoaGhoaKjHtzc3Nzc3OFlXVz'],
 ['莓','eYSInIaBjYqIfXmEiJqFgY2KiH1ycoRycnJycnJycn6IiIiIiIiIeXmEgYiIiIiIdXJycoRyiX1yfXpyfIeSiIiTjo+LfXyHjoiXjoiPiH1ydn1ycpGCgHJycnaIiIiIiI+IeXJycnJydH+JcnJycnJycnJycnJy'],
 ['乳','dnZ2ip19kXZ2dn2Jin54fY92dnZ5gHt5fn+OdnZ2dpB6iYl2kHZ2dnZ2dnZ2do92dnZ7ioqLlH2PdnZ2dnZ2fox4j3Z2dnZ2do6Ddo52dnZ2dnaenoqRd4KCf4qKg3Z2kHaEhHZ2d4N2do93hYR2fZ6DdnaOnY15'],
 ['酪','cnJycnJyh3hycnmFkY2DeZiGfXNycoeAcoiGhoVzdZmamox7k4NycnaGh4l/cniGcnJ1ioORh4SFfYR7dZN+iod/cnJ9e3WEcnyAiZmZhnJ2h5OLf4RycoRzdYVye3+EcnKDcnWQhouEhoaFhXN1iHJ8f4NycoJy'],
 ['草','c3NzgnNzd3dzc3qEh5WGgYuLiH5zc3OOc3N6enNzc3WHh4eHh4h9c3N3jYeHh4eJh3Nzd31zc3Nzd4hzc3eNiIeHiImIc3N3fnNzc3N3hnNzdpucm5ycnIdzeoSHh4mMiIiIfnqEh4eJjYiIiH5zc3Nzdn1zc3Nz'],
 ['薯','doGBh4B8h4SBeXaBgYeAfIeEgXlwfJKSk5KSkn5wcHuEh4eEhoF9cHB2gYOJgYSKd3B7kpKSkpKSkpKBcHB2gYeKgYFycHaBh4KBgYGHc3BwcHySkpKSknRwcHB8goGBgYdzcHBwfIOBgYGHc3BwcHBwcHBwcHBw'],
 ['南','dHR0dHt9dHR0dHqEh4eLjYiIiH56hIeHi42IiIh+dHR0dHt+dHR0dHSGmpubm5ubm3p0gXSAfXuEdIl6dIF3h46OkH2Ie3SCdHR4fnR0jHp0gHR0eH10dIp6dIGAh4mNiIOJenSBdHR3fnR0iXp0gnR0dHR0kpt0'],
 ['瓜','dnZ2dnZ2dnZ2dnZ2kZKSkpORknh2dpuSkpKTeHZ2dnaJdn9/dox2dnZ2iXZ/fnaKdnZ2dol2gnt2iXZ2dnaKdoZ5doh3dnZ3iHaFeoqEfnZ2fIR2hnaJe5B2doR7doiSloCceHiKdnabkpGHiYKEhHZ2dnZ2dnaO'],
 ['瓜','dXV1dXV1dXV1dXV1kJKSkZGQhXd1dZqSkpGReHV1dXWJdX5/dYl1dXV1iXV/fnWKdXV1dYh1gHt1iXV1dXaKdYV5dYh2dXV5iHWGepKEenV1foR3g3WaeoN1dZJ6fYiSmoCKeHiWdomako2Ii4KEdXV1dXV1dYiN'],
 ['焦','dHR9gHSDdnR0dHR0ioaGjIuGhnh0d46GhoyKhoZ4dYKNl5iYmJiSdH2AgHR0f3x0dHR0dIaGhoyKhYR0dHSGhoaMioWEdHR0f3R0gH10dHR0dIyYmJeYmJh8dHR6dXl4e3d6dHR6e3WBeYF3g3d/gnR0gHR9dHR/'],
 ['糖','cHB+cHBwe3BwcHd+f4aBhYmJhntzfn+NhoWHjYZ7cHuFhX+NmpubdHBwfXB/cHR/hXN2gIyGhYWHjZB9cXmBfYGBh4yQdHODf5KAcHOAcHB0fn6FhZCampl1f4J/cICCd3CMdHl5f3R9iYmFk3RwcH+LcYJ3cIx1'],
 ['不','foySkpKSkpKSh36MkpKSm5uSkod3d3d3d4+Bd3d3d3d3d4aEd3d3d3d3d3eTl4J3d3d3d3elfYaTg3d3d4CQd3uFd4mQfoGPgHd8hXd3kIl3d3d3e4R3d3d3d3d3d3yFd3d3d3d3d3d8hXd3d3d3d3d3d3d3d3d3'],
 ['不','eHh4eHh4eHh4eH+NlZWVnp6VlYl4eHh4eI6GeHh4eHh4eH2HeHh4eHh4eHiSh3h4eHh4eHiRi5uTf3h4eHiIkn2Ih5J4eHiMjHh9hnh4roaNlnh4foZ4eHiQeHh4eHyHeHh4eHh4eHh9iHh4eHh4eHh4foV4eHh4'],
 ['烤','c3OIc3OEhHN0e3Nzh3ODk5OFhHuAgIh7fIODfIJze4ONiIWTk5aLf3aDjXeFi5aPi39zhIhzc5OPc3Nzc3OIhImTjIuLd3Nzk4h+k4yLinNzdYaUc3Nzc4tzc4F6e3Vzc3WTc3yFc3Nzh4uNhXNzc3Nzc3Nzc3Nz'],
 ['、','fX19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX2ufX19fX19fX19rOF9fX19fX19fX2nfX19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX19'],
 ['厚','cXyEhISEhISEe3GGiISEhISEhHtxhnmWl5eXl35xcYd5i4SEhIZ+cXGHeYuEhISGfnFxhXmWl5eXl39xcYV7hISEhIR4cXGJe4SEhIqReHFxknJxcX6EcXFxdYl9hISLhISEe317cXJ7inJxcXFxcXFxcXFxcXFx'],
 ['蛋','dYeHh4eHiIeHfXWHh4eJj4iHjoRzc3N/doFzc4F6c3OGhHuOh4Zzc3OBhoaIj4iIhXuCgHNzdYJzc3Nzc3qPh4mPh4l9c3N6gnN2gXN2fXNzfZycnJycnH1zc3Nzc3eBc3l6c3OFh4eJjoeHh3Zzc3Nzc3Nzc39/'],
 ['記','dHSKdHR0dHR0dH6IkImGhomJj35+iImJhnR0dIJ+eI2dnYV0dHSDfnR0dHR0dHR0gX53gYmJfY+LiYl6d4GJiX2FeHR0dHR0dHR0hnh0dHR3ip2dhYZ4dHR0dYJ0d4OGd3R0gnWGiYqEhXh0dIR2g3R1hJCdnZ1+'],
 ['記','dHSIdHR0dHR0dH2IjoiFhYeIin19iIeIhXR0dIR9d5ubmIR0dHSEfXR0dHR0dHR0g312h4eGfI2IiIN5doeHhnyEdHR0dHR0dHR0hXR0dHR2mZuYhIV0dHR0dYx0g4KEdHSBgXWTh46DhHR0g4N2jHSDg4+bm5F9'],
 ['記','c3ODd3aLm5uRfXNzgX9zc3NzgX2FmZydjHdzc4F9doGHiHZzc3OBfXaBh4h4f4eHiX12gIeHfIaHh4J3doCHh3yBc3Nzc3R/h4d6gXNzc3N2hoeLfYFzc3d4doFzen2Ac3OBgXaLnJx9gXNzgIF3gnN5eoWcnJJ9'],
 ['事','cnJycnJycnJycniBg4SFiISDg3p4gYOEhYiEg4N6cnmVlZWVlZWJcnJ5eHJ1enJ1iXJydYSEhIiDhH5ycnqEg4SIg4SAcnJycnJ1enJzjHKDlJWVlZWVlZSDcnqEg4WHg4SNcnJ6hIOFiIODgXJycnKElXhycnJy'],
 ['事','c3Nzc31+c3Nzc36PlZWVlZWVlYRzc3Nzfn5zc3Nzc3yFhImKhIR/c3N7dnN+fnNzfnNzgIaEiYqEhH9zc3yEhIqKhISAc3qDhISKioSEin16g4SEiYmEhIp9dISVlZWVlZWBc3Nzc3N+fnNzc3Nzc3ODlIVzc3Nz'],
 ['本','d3d3d3yNd3d3d3d3d3d8ind3d3d8ipKSlZySkpCCd3d3d42ad3d3d3d3d3eQnHd3d3d3d3eLhY2SeXd3d3d+k3yKg4V3d3d3k3d7i3eRd3d3i4R3fIp3eJZ8gYaAkpSdkoeCgnd3d3d7ind3d3d3d3d3fIp3d3d3'],
 ['本','dnZ2doKEdnZ2dnZ2dnaDg3Z2dnaBlJycnJydnZmGdnZ2doyNenZ2dnZ2dnqKhn53dnZ2dneAhYOCe3Z2dnZ/hYODgoJ2dnZ2iICCg3uFeHZ3gIJ4goN2foJ4g4SKm5ycnJCHh3Z2dnaDhHZ2dnZ2dnZ2goR2dnZ2'],
 ['登','dXV1dXV1dXV1dXV5h4qLg3uEenh1fHp+gH6NfYB4dXWIhXZ1iYt4dXV1iJaamZmTdXV7hn51dXV1eoZ+e398h4eHiIB+fnV1gnV1dXWAdXV1dYJ2dXV1gnV1dXV8kIeHlIF1dXV1doR8eIt3dXV9mpqZmpmamZSC'],
 ['登','c3qamoqEd4Fzc3Nzc3OAd5KEfXxze36BdnOFe4Jzc3iLiYeHiYx7c3qDfn6Hh4J+hXx6gHyGh4eHgn18c3ODjIeHiYlzc3NzgYFzc3aAc3Nzc4ONh4eJiHNzc3N2hHNzgH1zc3Nzc3t9c4Fzc3N+kZqbm5ubm5iF'],
 ['要','dHR0dHR0dHR0dHmBhoaNiYyGhn10e4aHjYmMhoV1dIB1doJ7gXSLdXSAdXaCeoB0jHV0eoaGj4aGhoZ0dHR0dIR0dHx0dIGSmJiYmJiYmIp0dHWXdnR9enR0dHR/hoWJhnR0dHR0dICUhoSGdXR+kJh6dHR0dJOB'],
 ['1','dXd2doKNjXV2dnaCjZKUmo11dnZ2goaChpOMdXZ2dnZ2doWUi3Z1dXV2dnaGlYx2dnZ2d3d2hZSMdXZ2dnV1doWUjHZ2dnZ3d3aGlYt2dnZ2d3Z2hpWLdnZ2doKGjJOaloyKg3aChouLi4uLi4J2dnZ2dnZ2dnZ2'],
 ['1','d3Z2g46LdnV2d4GMkpSbi3V2dnaChoKHlIt1dXZ3dnZ3hpSLdXV2dnV2d4aVi3V2dnZ1dXaGlYx1dnZ2dnZ4h5WMdXZ2dXZ2d4aUi3V1dnZ2d3eGlIt1dXZ2g4eMk5qWioqCeIKHi4uLi4qLgnh2dnZ2dnV1dnZ2'],
 ['1','d3d3jox2dnd3d46Yj5yNdnZ3eHeIjHuWi3Z3d3h4d3d5l4x2d3d3eHd4eZaOd3d3eHl3dneXjXZ2d3p9eHd4l4x3eHd4eXh4eZeMdnZ3eHh3eHmVjXZ2d3d4iIyNm5eMi4R6d4iMjIyMjIyEend3d3d3d3d3d3d3'],
 ['1','d3d3d4GKgHd3d3d3jZWckoB3d3d3jJ2Lho1/d3d3d3d3d4WNgHd3d3d3d3eFjYB3d3d3d3d3hY2Ad3d3d3d3d4WNgHd3d3d3d3eFjYB3d3d3d3d3hY2Ad3d3d3d3d4WNgHd3d3d3d3eFjYB3d3d3jJ2dnZ2cm5t9'],
 ['2','dnZ1h5ycnJaDdnZ6fYB3dneCkZV2dnZ3dnZ2e42bdnZ2dnZ2dnyNmHZ2dnZ2d3aDjYx2dnZ2eHWEkoN2dnd4d3eSlIZ2dnZ2doGQh392dnZ2fIGRhnd2dnZ2eoaTmYqJiYmJiHmAiImJiYmJiYh2dnZ2dnZ2dnZ2'],
 ['2','d3d+kp2dnY93dnZ6f3t2dXiNlod3dnZ2dnZ3gJqKd3d2dnZ2d4OYiHZ3d3d3dneQi4F3dnZ2dneSkXd2d3d3dnaTlXZ2dnZ2fImShnd2dnd2fImMh3d2dnd3eYaXkoqKiYmJgXmBiYmJiYqJiYB2dnZ2dnd2d3V6'],
 ['2','d3eDjZeXko13d3eDh393d4aVjnd3d3d3d3d6fZd3d3d3d3d3en2Xd3d3d3d3d32CkXd3d3d3d3eGlIJ3d3d3d3eCjo53d3d3d3eCj4V3d3d3d3eAjoV3d3d3d3eJjoV3d3d3d3eIkYR3d3d3d3d5lpiYmJeYmJd5'],
 ['/','d3d4eHd4fYGjgHt4eHh4eouajXl7eHh4eX+Sn313e3d5eXqHk5F4eHl3eHl+kZCBd3h3eXh5j5aAeHh5end5gpSMeXd3d3h5f5CTfXh5eHh4eY6Vi3l4eHh4en6gk394eHd4eXuOnIp4eHh3eHmDpX16eHh4eHh4'],
 ['/','eHh4d3d5gZGRfHl4eHh5e5qUg396eHh4eISejXp/eXh4eXmWkYR4eHh4eXqCn4B8eHh4eHh5pIh5eHh5eXmBip54eXh3eHh7kaOCeHd4eHh5hJSZenh4eHh4fY+ShXh4eXh3f4SUinp4d3h4eH+UkHl4eHh4eHh4'],
 ['5','fH+bm5ycm5CFdnyAmnh4d3Z2dnZ7f5p5d3d2dnZ3e3+aenZ3d3Z2dnt/m4uJiYN5dnd4d3d2dnuNj4J3d3d2dnh3fo2Ud3d3dnd2dn6OmHl7gHt3dnqJkIx2fIGLiomNjYR9d3d3h4mJiYB3dnd2dnZ2d3d2dnZ3'],
 ['6','d3WAnZycl4N1dnmSjHd3dnZ1dXaElXl2dnZ2dXV2j4l2dnZ2dnV1dpWEhImJh352dnaZk353doOShnh1mYl1dXd6io6DdpKGdXZ2eImMgHWEknx1dn+Nh3p2eYqOiYmNiXx2dnZ4h4mJhnx2dnZ2dXV2dnZ2dnZ2'],
 ['7','kZydnZydnZ2df3h4eHh4eIWPjHh4eHh4eHyNjH54eHh4eHiCkIZ5eHh4eHh8io5+eHh4eHh4i4+FeHh4eHh4fZqPfXh4eHh4eIuQhHh4eHh4eHyXg314eHh4eHiIl3p5eHh4eHh4hIV4eHh4eHh4eHh4eHh4eHh4'],
 ['8','dHyZmpmUgXR0dIOUeXR0gI2BdXSJjXV0dH2Lg3V0gpN+dHaEi310dHiHjoeJiYB2dHR3lZl7iZiLeXV0kI10dHR/jYN0dZd8dHR0doiKfHSTh3R0dXyMh3l0go6Hh4eLiXx1dHV/h4eHhHt0dHR0dHR0dHR0dHR0'],
 ['3','d3eCjpmZi313d3d7iYB3eouYfXd3d3d3d3eDjoh3d3d3d3d3h5aCd3d3d3d3gIyOd3d3d4+UmY59d3d3d3d3d3eAkJh9d3d3d3d3d4GKk3d3d3d3d3d9g5J3d3d3d3d3gIqPd3eNeXh3eouYfXd3eZiYmZiIeXd3'],
 ['4','dnZ2dnaHmYh2dnZ2dnZ8i5iJdnZ2dnZ3iIyNiXZ2dnZ2g4h+i4l3dnZ2fYuEeYuIdnZ2d4mKeHqNiXd2doOMf3Z5i4h2dnaJhnZ2eYuJd3Z2lpubm5ycm5B2dnZ2dnZ5i4l3dnZ2dnZ2eYuJdnZ2dnZ2dnuNiHZ2']
].map(([letter,encoded])=>({letter,vector:Array.from(atob(encoded),v=>(v.charCodeAt(0)-127)/126)}));
// Approximate the ink density inside each subregion instead of comparing binary pixels.
function gridFeatures(gray,w,ink,count){
 const {left,right,top,bottom,threshold}=ink;
 const height=bottom-top+1;
 const pad=Math.min(1.5,height/14);
 const step=(right-left+1+pad*2)/count;
 const vectors=[];
 for(let n=0;n<count;n++){
  const vector=[];
  for(let y=0;y<12;y++){
   for(let x=0;x<10;x++){
    let sum=0;
    for(const dy of [.25,.75]){
     const py=top+Math.floor((y+dy)*height/12);
     for(const dx of [.25,.75]){
      const px=Math.floor(left-pad+(n+(x+dx)/10)*step);
      sum+=Math.max(0,threshold+40-gray[py*w+px]);
     }
    }
    vector.push(sum/4);
   }
  }
  const mean=vector.reduce((s,v)=>s+v,0)/vector.length;
  const norm=Math.sqrt(vector.reduce((s,v)=>s+(v-mean)**2,0))||1;
  vectors.push(vector.map(v=>(v-mean)/norm));
 }
 return vectors;
}
function gridSimilarity(a,b){
 let dot=0;
 for(let i=0;i<a.length;i++)dot+=a[i]*b[i];
 return dot;
}
function readGridGlyphs(gray,w,ink,kind){
 const direct=matchGridText(gray,w,ink,kind);
 if(direct||kind!=='date')return direct;
 // A faint edge at the side of a digit can move the header bounds by one pixel.
 const matches=new Set();
 for(const side of ['left','right']){
  for(const offset of [-1,1]){
   const shifted={...ink,[side]:ink[side]+offset};
   const guess=matchGridText(gray,w,shifted,kind);
   if(guess)matches.add(guess);
  }
 }
 return matches.size===1?[...matches][0]:'';
}
function matchGridText(gray,w,ink,kind){
 const ratio=(ink.right-ink.left+1)/(ink.bottom-ink.top+1);
 const numeric=kind==='date'||kind==='qty';
 const alphabet=gridAlphabet.filter(g=>numeric===/[0-9/]/.test(g.letter));
 let counts;
 if(kind==='date')counts=[3,4,5];
 else if(kind==='qty')counts=[1,2,3];
 else{
  const target=Math.round(ratio*.94);
  counts=[target,target+1,target-1,target+2,target-2].filter(n=>n>0&&n<=32);
 }
 for(const count of counts){
  if(numeric&&(ratio/count<.39||ratio/count>.91))continue;
  let value='';
  for(const feature of gridFeatures(gray,w,ink,count)){
   let best=0,second=0,ch='';
   for(const ref of alphabet){
    const score=gridSimilarity(feature,ref.vector);
    if(score>best){
     if(ref.letter!==ch)second=best;
     best=score;
     ch=ref.letter;
    }else if(ref.letter!==ch)second=Math.max(score,second);
   }
   if(best < (numeric ? 0.88 : 0.78)||best-second<.08)break;
   value+=ch;
  }
  if(value.length!==count)continue;
  if(kind==='date'&&!/^\d{1,2}\/\d{1,2}$/.test(value))continue;
  if(kind==='qty'&&!/^\d+$/.test(value))continue;
  return value;
 }
 return '';
}
async function readOrderGrid(file,year,progress){
 const bmp=await createImageBitmap(file);
 let w=bmp.width,h=bmp.height;
 if(w*h>12000000){bmp.close();throw Error('圖片太大，請裁切至表格外框。')}
 const c=document.createElement('canvas');c.width=w;c.height=h;
 const ctx=c.getContext('2d');ctx.drawImage(bmp,0,0);bmp.close();
 const rgba=ctx.getImageData(0,0,w,h).data;
 const gray=Uint8Array.from({length:w*h},(_,i)=>(rgba[4*i]+rgba[4*i+1]+rgba[4*i+2])/3);
 const xs=gridRules(gray,w,h,true),ys=gridRules(gray,w,h,false);
 if(xs.length<4||xs.length>12||ys.length<3||ys.length>90)throw Error('無法定位表格，請將圖片裁切至外框，保留品項、備註及日期欄的格線。');
 const workers={};
 async function getWorker(language){
  if(!workers[language]){
   await loadOcr();
   workers[language]=await Tesseract.createWorker(language,1);
  }
  return workers[language];
 }
 try{
  let previous='';
  const uncertain=new Set();
  async function cell(r,col,kind){
   const ink=gridInk(gray,w,xs[col]+2,ys[r]+2,xs[col+1]-2,ys[r+1]-2,kind==='date');
   if(!ink)return '';
   const {left,right,top,bottom,threshold}=ink;
   const labelKind=kind==='item'||kind==='note';
   const match=readGridGlyphs(gray,w,ink,kind);
   if(match)return match;
   uncertain.add(r+'-'+col);
   const worker=await getWorker(labelKind?'chi_tra':'eng');
   const tile=document.createElement('canvas');const scale=3;
   tile.width=(right-left+1)*scale+24;tile.height=(bottom-top+1)*scale+24;
   const t=tile.getContext('2d');t.fillStyle='white';t.fillRect(0,0,tile.width,tile.height);
   if(labelKind){
    // Resample the original antialiased strokes before enhancing contrast.
    t.imageSmoothingEnabled=true;t.imageSmoothingQuality='high';
    t.drawImage(c,left,top,right-left+1,bottom-top+1,12,12,tile.width-24,tile.height-24);
    const pixels=t.getImageData(0,0,tile.width,tile.height);
    for(let i=0;i<pixels.data.length;i+=4){
     const v=(pixels.data[i]+pixels.data[i+1]+pixels.data[i+2])/3;
     const level=Math.max(0,Math.min(255,(v-threshold+60)*2.3));
     pixels.data[i]=pixels.data[i+1]=pixels.data[i+2]=level;
    }
    t.putImageData(pixels,0,0);
   }else{
   t.fillStyle='black';
   for(let y=top;y<=bottom;y++)for(let x=left;x<=right;x++)if(gray[y*w+x]<threshold)t.fillRect(12+(x-left)*scale,12+(y-top)*scale,scale,scale);
   }
   if(kind!==previous){
    await worker.setParameters({tessedit_pageseg_mode:'7',tessedit_char_whitelist:kind==='qty'?'0123456789':kind==='date'?'0123456789/.-':''});previous=kind;
   }
   let value=(await worker.recognize(tile)).data.text.normalize('NFKC').replace(/\s+/g,'');
   if(kind==='qty'&&!value){
    await worker.setParameters({tessedit_pageseg_mode:'8'});
    value=(await worker.recognize(tile)).data.text.trim();
    previous='';
   }
   if(labelKind&&!/[\u3400-\u9fff]/.test(value))return '?';
   return value||'?';
  }
  const dates=[];
  for(let j=2;j<xs.length-1;j++){
   const raw=await cell(0,j,'date'),m=raw.match(/^(\d{1,2})[/.\-](\d{1,2})$/);
   const iso=m?year+'-'+m[1].padStart(2,'0')+'-'+m[2].padStart(2,'0'):'';
   dates.push(iso&&Number.isFinite(Date.parse(iso))&&new Date(iso).toISOString().startsWith(iso)?iso:'');
  }
  const rows=[];
  for(let r=1;r<ys.length-1;r++){
   progress('正在辨識第 '+r+'／'+(ys.length-2)+' 列');
   const item=await cell(r,0,'item'),note=await cell(r,1,'note'),qty=[];
   for(let j=2;j<xs.length-1;j++)qty.push(await cell(r,j,'qty'));
   const strip=document.createElement('canvas');
   strip.width=xs[2];strip.height=ys[r+1]-ys[r];
   strip.getContext('2d').drawImage(c,0,-ys[r]);
   rows.push({item,note,qty,crop:strip.toDataURL()});
  }
  return {dates,rows,uncertain};
 }finally{await Promise.all(Object.values(workers).map(worker=>worker.terminate()))}
}
let gridFile=null,gridPreviewUrl='',gridDirty=false;
function gridChanged(){
 gridDirty=true;
 $('gridSummary').hidden=true;
 $('gridResult').textContent=currentSource==='grid'?'表格已變動，請重新產生候選單。':'';
 if(currentSource==='grid')$('sendMsg').textContent='下方仍是上一次的候選單，請重新產生後再送審。';
}
function clearGridIssue(){
 $('gridEditor').querySelector('.gridError')?.remove();
 $('gridEditor').querySelector('[aria-invalid]')?.removeAttribute('aria-invalid');
}
function gridIssue(message,field){
 const result=$('gridResult');
 result.textContent=message;
 if(!field){result.scrollIntoView({block:'center'});return}
 field.setAttribute('aria-invalid','true');
 const hint=document.createElement('div');
 hint.className='gridError';
 hint.textContent=message;
 field.before(hint);
 field.focus({preventScroll:true});
 field.scrollIntoView({block:'center'});
}
function resetGridFile(){
 gridFile=null;
 clearGridIssue();
 gridChanged();
 $('gridCells').replaceChildren();
 $('gridPreview').removeAttribute('src');
 $('gridEditor').hidden=true;
 $('gridStatus').textContent='';
 if(gridPreviewUrl)URL.revokeObjectURL(gridPreviewUrl);
 gridPreviewUrl='';
}
function gridEditorHtml(dates,rows,uncertain){
 const marker=(r,c)=>uncertain.has(r+'-'+c)?' data-uncertain':'';
 const headers=dates.map((date,col)=>
  '<label>取餐日 '+(col+1)+'<input type="date" data-date-col="'+col+'"'+marker(0,col+2)+' value="'+esc(date)+'"></label>'
 ).join('');
 const body=rows.map((row,index)=>{
  const r=index+1;
  const quantities=row.qty.map((value,col)=>{
   const day=dates[col]?dates[col].slice(5).replace('-','/'):'第 '+(col+1)+' 欄';
   return '<label><span data-grid-day="'+col+'">'+esc(day)+'</span>'+
    '<input inputmode="numeric" aria-label="第 '+r+' 列第 '+(col+1)+' 欄數量"'+marker(r,col+2)+' value="'+esc(value)+'"></label>';
  }).join('');
  return '<tr><td><img class="gridCrop" alt="原表第 '+r+' 列品名及備註" src="'+row.crop+'">'+
   '<div class="gridFields"><label class="gridValue">品項<input list="gridMenu"'+marker(r,0)+' value="'+esc(row.item)+'"></label>'+
   '<label class="gridValue">備註<input'+marker(r,1)+' value="'+esc(row.note)+'"></label></div>'+
   '<div class="gridQty">'+quantities+'</div></td></tr>';
 }).join('');
 return '<thead><tr><th><div class="gridDates">'+headers+'</div></th></tr></thead><tbody>'+body+'</tbody>';
}
async function scanOrderGrid(){
 const file=$('gridImage').files[0];
 if(!file){alert('請先選擇一張表格截圖');return}
 resetGridFile();
 const status=$('gridStatus');
 $('gridImage').disabled=true;
 $('gridScan').disabled=true;
 status.textContent='正在讀取格線…';
 try{
  const {dates,rows,uncertain}=await readOrderGrid(file,new Date().getFullYear(),msg=>status.textContent=msg);
  gridPreviewUrl=URL.createObjectURL(file);
  $('gridPreview').src=gridPreviewUrl;
  $('gridMenu').innerHTML=menu.map(m=>'<option value="'+esc(m.name)+'"></option>').join('');
  const cells=$('gridCells');
  cells.innerHTML=gridEditorHtml(dates,rows,uncertain);
  $('gridEditor').oninput=()=>{clearGridIssue();gridChanged()};
  cells.oninput=event=>{
   const field=event.target;
   field.removeAttribute('data-uncertain');
   const col=field.dataset.dateCol;
   if(col===undefined)return;
   cells.querySelectorAll('[data-grid-day="'+col+'"]').forEach(label=>{
    label.textContent=field.value?field.value.slice(5).replace('-','/'):'第 '+(Number(col)+1)+' 欄';
   });
  };
  gridFile=file;
  $('gridResult').textContent='';
  $('gridEditor').hidden=false;
  status.textContent='已讀取 '+rows.length+' 列。每列上方附有原圖，請核對後產生候選單。'+
   (uncertain.size?'橘框標示 '+uncertain.size+' 格需特別核對。':'');
 }catch(e){status.textContent='表格辨識失敗：'+e.message}
 finally{$('gridImage').disabled=false;$('gridScan').disabled=false}
}
function createGridCandidates(){
 clearGridIssue();
 gridDirty=true;
 $('gridSummary').hidden=true;
 if(!gridFile){
  $('gridStatus').textContent='請重新選圖並按「辨識日期表格」。';
  $('gridStatus').scrollIntoView({block:'center'});
  return;
 }
 try{
  const customer=$('gridCustomer').value.trim();
  if(!customer)return gridIssue('請填寫這張表的客人名稱。',$('gridCustomer'));
  const headers=Array.from($('gridCells').querySelectorAll('th input'));
  const dates=headers.map(e=>e.value);
  for(const [i,d] of dates.entries()){
   if(!d||dates.indexOf(d)!==i)return gridIssue('第 '+(i+1)+' 個取餐日'+(d?'重複，請修正。':'尚未填寫。'),headers[i]);
  }
  const draft=[],totals=dates.map(()=>0);
  for(const [r,tr] of Array.from($('gridCells').querySelectorAll('tbody tr')).entries()){
   const fields=Array.from(tr.querySelectorAll('input'));
   const [item,notes,...values]=fields.map(e=>e.value.trim());
   for(const [col,v] of values.entries()){
    if(!v||v==='0')continue;
    const row='第 '+(r+1)+' 列';
    if(!item||item.includes('?'))return gridIssue(row+'的品名需要確認。',fields[0]);
    if(notes.includes('?'))return gridIssue(row+'的備註需要確認。',fields[1]);
    if(!/^\d{1,3}$/.test(v)||Number(v)<1)return gridIssue(row+' '+dates[col].slice(5)+' 的數量請填 1 至 999，未訂請留空。',fields[col+2]);
    const p=newCandidate({customer,date:dates[col],item,qty:Number(v),notes,sourceIndex:0,line:r*20+col,baseFlag:true,flag:true,reason:'日期表格，請核對原圖'});
    normalizeCandidateItem(p);draft.push(p);totals[col]+=Number(v);
   }
  }
  if(!draft.length)return gridIssue('表格沒有可匯入的數量，請至少填寫一格。');
  // Hash only when the photo is needed for submission. Rebuilding a draft
  // must not depend on rereading a mobile file handle or uploading anything.
  selectedFiles=[gridFile];fileHashes=[];fileTexts=[];currentSource='grid';
  gridSourceText=$('rawText').value=draft.map(p=>p.date+' '+p.item+' ×'+p.qty+' '+p.notes).join('\n');
  proposals=draft;
  $('candidateValidation').classList.add('hidden');
  drawCandidates();
  gridDirty=false;
  const summary=$('gridSummary');
  const message=customer+'｜已產生 '+draft.length+' 筆候選，共 '+totals.reduce((a,b)=>a+b,0)+' 件。'+dates.map((d,i)=>d.slice(5).replace('-','/')+' 共 '+totals[i]+' 件').join('、');
  $('gridResult').textContent=message;
  summary.textContent=message+'。請核對下方品項，勾選後再送審。';
  summary.hidden=false;
  summary.focus({preventScroll:true});
  summary.scrollIntoView({block:'start'});
 }catch(e){gridIssue('無法產生候選單，請核對表格。'+e.message)}
}
