/* Generic text for a birthday-themed demo. There is no recipient information in this file. */
(function(){
  const name=window.BirthdayClock.displayLabel;
  window.HOUSE_CONTENT={
    title:'为你留了一盏灯',
    name,
    subtitle:name==='寿星'?'欢迎来到你的 20 岁生日小屋':name+'，欢迎来到你的 20 岁生日小屋',
    invitation:'随便逛逛，或直接打开桌上的礼盒。',
    signature:'把这间小屋送给你的人',
    letter:['欢迎来到这间生日小屋。','今天不用赶时间。','书架、窗边和唱片里藏了几句话，想找就找。礼盒随时可以拆，吹完蜡烛就能读生日信。','如果沙发上的小猫睡着了，也可以先陪它待一会儿。'],
    memories:{
      letter:{icon:'✉',title:'一扇只为你留着的门',text:'如果今天有一点忙，就在这间小屋里坐一会儿。今天你不用做得特别好，也值得收到很多喜欢。',caption:'第一份心意 · 被惦记',photo:''},
      books:{icon:'❧',title:'夹在相册里的一张便签',text:'做这间小屋的时候，我想把你从出生到二十岁的照片，一页一页放进来。没有照片的年份也值得留一页。二十岁生日快乐。希望往后的日子，你想走快就走快，想停下来也不用解释。',caption:'第二份心意 · 成长相册',photo:''},
      drawer:{icon:'◷',title:'把这一刻留久一点',text:'时钟走它的，你走你的。要是今天只能做成一件小事，那件小事也算数。',caption:'第三份心意 · 时间',photo:'assets/photos/memory-02.svg'},
      plant:{icon:'♧',title:'慢慢长大，也慢慢开花',text:'小花不会因为别人先开，就少开一朵。愿你也给自己一点时间，等到属于你的好天气。',caption:'第四份心意 · 生长',photo:'assets/photos/memory-03.svg'},
      music:{icon:'♫',title:'把这一首留给今天',text:'有时候一首歌会替人记住那天的心情。下次听到喜欢的歌，别急着切掉，听它放完吧。',caption:'第五份心意 · 旋律',photo:'assets/photos/memory-04.svg'}
    },
    finale:{title:'生日快乐！',lines:['愿你的二十岁，有想做的事，有说走就走的下午，也有累了就能歇一歇的地方。','不用急着成为谁。先做自己喜欢的事，过自己喜欢的日子。'],gift:'小屋的灯会一直亮着。生日快乐。'}
  };
})();
