/* The four bound albums are printed on the top shelf. */
(function(){
  const titles=[
    "故事从这里开始","慢慢长大的日子","有了自己的样子","写给二十岁的你","窗台花事","猫的午睡地图",
    "今天不必赶路","唱片的另一面","楼上的月亮","留到明天的信","把云带回去","花盆里的小雨",
    "还没写完的信","木地板会记得","晚安练习册","走慢一点也好","家里有人等","第廿个愿望"
  ];
  const bounds=[[0,5],[6,12],[13,17],[18,20]];
  const volumes=bounds.map(([first,last],index)=>Object.freeze({first,last,title:titles[index]}));
  window.BIRTHDAY_BOOKS=Object.freeze({titles:Object.freeze(titles),volumes:Object.freeze(volumes)});
})();
