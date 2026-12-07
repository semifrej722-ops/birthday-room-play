/* Optional copy for the verified portrait invitation. No recipient data here. */
(() => {
  const memories={
    letter:['兄弟，今天你最大','二十岁生日快乐！今天先别忙着赶下一件事，拆了礼物、吹了蜡烛再说。'],
    books:['二十岁，以后接着写','书架上给你从零岁到二十岁留了位置。想放照片就放，想留白也行。你的相册，当然你说了算。'],
    drawer:['按你的节奏来','比你早出发的人多了去了，也没人规定你非得跟他们跑一条路。往你想去的地方走就行。'],
    plant:['别光顾着硬扛','花缺水就浇，人累了就歇。遇到糟心事想吐槽，找我就行。'],
    music:['这首留给今天','歌可以单曲循环，生日不能重播。今天该吃吃、该笑笑，别把二十岁过得跟普通周一似的。']
  };
  const letter=[
    '二十岁生日快乐，兄弟！平时喊你一声兄弟挺顺口，正经话反倒说得少。今天就借你的生日说一句：有你这个兄弟，挺好。',
    '新的一岁，想做的事就去试。走弯路也没啥，谁不是边走边找方向。遇到好事记得跟我显摆，碰上糟心事也别自己憋着，想说就找我。',
    '做这间小屋没想那么复杂，就想让你打开的时候笑一下，知道今天有人记得。沙发上那只猫你随便摸，墙上那张照片嘛，主角当然得是你。',
    '最后祝你身体好，觉睡够，饭吃香，想去的地方都能去。愿望不用告诉我，等实现了，记得叫我吃顿饭。'
  ];
  window.BrotherCopy={
    memories,letter,
    signature:'你兄弟',
    coverTitle:'给我兄弟的二十岁',
    coverCaption:'今天你最大，进屋拆礼物！',
    entrance:['{name}，二十岁生日快乐！','做了间小屋给你，随便逛，不考你记住了几个彩蛋。','照片挂在墙上，礼盒放在桌上。想先拆礼盒也行，今天的规矩你说了算。'],
    forRoom(config){
      const text={...config.memories};
      for(const [id,[title,body]] of Object.entries(memories))text[id]={...text[id],title,text:body};
      return {...config,title:'给我兄弟的二十岁',subtitle:config.name+'，二十岁生日快乐！',invitation:'别客气，进来坐。桌上的礼盒是你的。',signature:this.signature,letter:this.entrance,memories:text,finale:{title:'兄弟，二十岁生日快乐！',lines:this.letter,gift:'愿望成了，记得叫我吃顿饭。'}};
    }
  };
})();
