index =0
level=1;
var x = [0,0,0,0,0,0,0,0,0]
var selectedCell = null;
function generateNumbers()
{
 // var x = [0,0,0,0,0,0,0,0,0];
  var neededSum=100;
 
		  foundX0 = false;
          genOver = false;
         reptns = 0;
		do {
            reptns++;
            if(reptns>200){//Takes too much time abort
                break;
            }
			x[0] = getRandomNumber(x,neededSum);
            if(x[0]==-1){
                continue;
            }

			x[1] = getRandomNumber(x,neededSum-x[0]);
			if (x[1]<=0 || isElementPresentInArray(x, x[1],0) ||x[1]==-1) {
				clearAllArrayElements(x);
				continue;
			}
			x[2] = neededSum - x[0] - x[1];
			if ((x[2] <= 0) || isElementPresentInArray(x, x[2], 1)) {
				clearAllArrayElements(x);
				continue;
			}
			x[3] = getRandomNumber(x,neededSum-x[0]);

			x[6] = neededSum - x[0] - x[3];
			if ((x[6] <= 0) || isElementPresentInArray(x, x[6], 5) || (x[3] == -1)) {
				clearAllArrayElements(x);
				continue;
			}


			x[4] = getRandomNumber(x,neededSum-x[1]-1);
			if ((x[4] == 0) || isElementPresentInArray(x, x[4], 3) || (x[4] == -1)) {
				clearAllArrayElements(x);
				continue;
			}
			x[5] = neededSum - x[4] - x[3];
			if (x[5]<=0 ||isElementPresentInArray(x, x[5],4)) {
				clearAllArrayElements(x);
				continue;
			}
			x[7] = neededSum - x[1] - x[4];
			if (x[7]<=0 ||isElementPresentInArray(x, x[7],6)) {
				clearAllArrayElements(x);
				continue;
			}
			x[8] = neededSum - x[6] - x[7];
			if (x[8]<=0 ||isElementPresentInArray(x, x[8],7)) {
				clearAllArrayElements(x);
				continue;
			}
			genOver = true;
} while( !genOver  );
return x;
     }
 /************************************************************/
 function generateRandomNumber(max,min){
    return Math.floor(Math.random()*(max-min)+min);
 }
/*******************************************/
	 function getRandomNumber(x,randSeed) {
		  var num;
          reptns = 0;
		while (true) {
			num = generateRandomNumber(randSeed,1)
            reptns++;
            if(reptns>50){
                num = -1; break;
            }
			/*if (num == 0 || num >= (randSeed-5)) {//TODO is it right??
				continue;
			}*/
			if(isElementPresentInArray(x,num,8)){
				continue;
			}

			break;



		}
		return num;
	}
/**********************************************/
function shuffle(arra1,l) {
    var ctr = l, temp, index; 
    while (ctr > 0) { 
        index = Math.floor(Math.random() * ctr); 
        ctr--; 
        temp = arra1[ctr];
        arra1[ctr] = arra1[index];
        arra1[index] = temp;
    }
    return arra1;
}
/*****************************************************/
function clearAllArrayElements(x)
{
   for(i=0;i<9;i++)
     x[i]=0;
}

/**********************************************/
var optionArray=[0,0,0,0,0,0,0,0,0]
var arr = [0,0,0,0,0,0,0,0,0,0];
var maxshown=6;
function showNumbers(x,restart)
{
     if(restart==false){
      arr = [0,0,0,0,0,0,0,0,0,0];
     
     var i= 0;
     var j = 0;
    
     for (;i<maxshown;)
     {
          var n = generateRandomNumber(0,9)
         
          if(arr[n]==0)
          {
             arr[n]=x[n];
             i++;
           }
          
     }
     }
     
     for(i=0;i<9;i++)
     {
        var qnNum = "n"+i; 
        var el = document.getElementById(qnNum);
        if(arr[i]>0){
           el.textContent = arr[i];
          el.disabled=true;
           }
        else{
        	el.disabled=false;
           el.textContent=" "
           optionArray[index++]=x[i]
         }
      }
      showOptions()
     

}
/*****************************************************/
function showOptions()
{
    var l = 0;
    for(i=0;i<9;i++)
       if(optionArray[i]==0)
          break;
    l = i
  
    shuffle(optionArray,l)
    index = 0
    for(i=0;i<9;i++)
    {
        if(optionArray[i]==" ")
            optionArray[i]=0;
       if(optionArray[i]==0 )
          {
              var m = i+1
              var btn = document.getElementById("ans"+m)
              btn.style.display = "none"
          }
    }     
    for(i=0;i<l;i++)
      showAsOption(i+1,optionArray[i])

    
       
    }
/*****************************************************/
function showAsOption(index,value)
{
    
              console.log("value is"+value);
        var btn = document.getElementById("ans"+index);
        
           btn.textContent = value
           btn.style.display = "inline"
     
      
}
/******************************************************/ 
function startGame()
{
    clearOptions();
    levelCompleted = false;
    //can we have cleararray call here?
    var x = generateNumbers();
    showNumbers(x,false);
    var levelHeader = document.getElementById("level");
    levelHeader.textContent="Number Puzzle - Level "+level;
    undobutton = document.getElementById("undo");
    undobutton.disabled = true;
}
/******************************************************/
 function isElementPresentInArray( x,   num,  tillIndex) {
		 for(  i=0;i<=tillIndex;i++){
			 if(x[i]==num){
				 return true;
			 }
		 }
		 return false;
	}
/*************************************************************/
function isValid(cellid)
{
     var answer=[0,0,0,0,0,0,0,0,0];
     for(i=0;i<9;i++)
     {
        var elid = "n"+i;
        var element = document.getElementById(elid);
        var ans = element.innerHTML;
        answer[i] = ans;
     }
     var i=0;
     for(row = 0;row<3;row++)
       {
          var sum=0;
          for(col=0;col<3;col++)
             sum = sum+parseInt(answer[(row*3)+col]);
	 
          if(sum!=100){
          	
          	str="row";
          	rowcol = row+1; 
          	return [false,str,rowcol];
          }
              
       }
     for(col = 0;col<3;col++)
       {
          var sum=0;
          for(row=0;row<3;row++)
             sum = sum+parseInt(answer[(row*3)+col]);
         // console.log("sum is "+sum);
          if(sum!=100){
          	str="column";
          	rowcol = col+1;
          	return [false,str,rowcol];
          }

       }
     return [true,"",0];

}
/***********************************************************/
function submitAnswer()
{
    var message = document.getElementById("message");
    str="";
    rowcol = 0;
    var [validAnswer,str,rowcol]=isValid();
    if(validAnswer)
    {
    	if(level==7){
    		showDialog("Excellent! \n You have completed the last level");
    	}else{
            showDialog("Wonderful! \n Level "+level+ " Completed.");
        }
        
      
       if(maxshown>=0)
         { maxshown--; 
         level++;}
        toClear = true;   
        
        levelCompleted = true;
    }
    else
    {
    	toClear = false;
    	var errorMessage="";
    	if(str==="row"){
    		errorMessage = "Error"+"\n\n"+ " Sum of row "+rowcol+" is  not 100";
    	}else if(str==="column"){
    		errorMessage = "Error"+"\n\n"+ "Sum of column "+rowcol+" does not add to 100";
    	}
    	showDialog(errorMessage);
    	 
    }
}
/*********************************************************/
function clearOptions()
{
    for(i=1;i<=4;i++)
    {
         var m = "ans"+i
         var btn = document.getElementById(m)
         btn.textContent = ""
         btn.style.display = "none"
    }
    index = 0
}
/*********************************************************/
function allowDrop(ev)
{

   ev.preventDefault()
   
}
/*********************************************************/
function drag(ev)
{     
     
     ev.dataTransfer.setData("text",ev.target.id)
}
/*********************************************************/
var undoStack=[];
function drop(ev)
{
     ev.preventDefault()
     var data = ev.dataTransfer.getData("text")
     var el = document.getElementById(data) 
     if(ev.target.innerHTML!=""  && ev.target.innerHTML!=" ")
       return
     ev.target.textContent = el.textContent
     el.textContent = " "
     el.style.display= "none"
     checkCompletion()
     stackNum = ev.target.innerHTML
     stackPlace = ev.target.id
      optionPlace = data

     var undoElement = [stackNum,stackPlace,optionPlace];
     undoStack.push(undoElement);
        // ev.target.innerHTML = data
    // document.getElementById(data).innerHTML = ""
    undobutton = document.getElementById("undo");
    undobutton.disabled = false;
    
}
/*********************************************************/
function restartGame()
{
    clearOptions()
  //  var x = generateNumbers();
    showNumbers(x,true);
    undobutton = document.getElementById("undo");
    undobutton.disabled = true;
}
/******************************************************/
function checkCompletion()
{
     console.log("In check completion")
      for(i=0;i<9;i++)
     {
        var elid = "n"+i;
        var element = document.getElementById(elid);
        if(element.innerHTML.trim()=="")
            return
     }
     submitAnswer()
}
/******************************************************/
 function showDialog(message)
 {
 	 el = document.getElementById("dia")
 	 
 	   
 	 msgel = document.getElementById("msg")
 	  
 	 msg.textContent = message;
 	  
 	 el.addEventListener("close",(event)=>{
 	 	closeGameEndDialog();
 	 	
 	 });
 	  el.showModal();
 	// gridel = document.getElementById("grid")
 	 //gridel.style.display = "none"
 }
 /******************************************************/
function hideDialog()
 {
 	 el = document.getElementById("dia");
 	 el.close();//close dialog
 	// gridel = document.getElementById("grid")
 	// gridel.style.display = "block"
 	 
 	 if(toClear==true){
 	 	 
 	 	clearArray()
 	 	//clearAllArrayElements(x);
 	 	showNumbers(x,false)
 	 	startGame();
 	 }
 }
 /************************************************/
 function undo()
 {
 	
 //	console.log( stackNum)
    
 	a = undoStack.pop();
 	/*element = document.getElementById(a[1]);
 	element.textContent = " ";
 	
 	
 
 	optionElement = document.getElementById(a[2])
 	optionElement.textContent = a[0];
 	optionElement.style.display = "inline";
 	
 	
 	console.log("undo stack length is "+undoStack.length);
 	if(undoStack.length==0){
 		undobutton = document.getElementById("undo")
 	    undobutton.disabled = true;
 	}*/
 	var number = a[0];
 	var fromId = a[1];
 	var toId = a[2];
 	
 	var fromElement = document.getElementById(fromId);
 	fromElement.textContent = number;
 	fromElement.style.display="inline";
 	
 	var toElement = document.getElementById(toId);
 	toElement.textContent="";
 	
 	if(undoStack.length==0){
 		undobutton = document.getElementById("undo")
 	    undobutton.disabled = true;
 	}
 	
 	
 }
/**********************************/
 function clearArray()
 {
 	l = x.length
 	for(i=0;i<l;i++)
 	   x[i]=0;
 }
 /**************/
 function dragover(ev){
 	ev.preventDefault();
 }
 /******************/
 function showHelp(){
 	var mess="Drag and drop numbers into the grid so that sum of each row is 100 and sum of each column is 100. "
 	showDialog(mess);
 }
 /*************/
 function buttonSelected(a){
 	removeAllSelected();
 	selectedCell = a;
 	a.classList.add("selected-cell");
 	
 }
 /*************/
 function setCellValue(a){
 	number = a.textContent;
 	if(selectedCell!=null){
 		toCellId = selectedCell.id;
 		selectedCell.textContent=number;
 		selectedCell.classList.remove("selected-cell");
 		
 		a.textContent=" ";
 		a.style.display="none";
 		  		checkCompletion();
  		 stackNum =number;
         stackPlace = a.id;
         stackToPlace = toCellId;

     var undoElement = [stackNum,stackPlace,stackToPlace];
     undoStack.push(undoElement);
        // ev.target.innerHTML = data
    // document.getElementById(data).innerHTML = ""
    undobutton = document.getElementById("undo");
    undobutton.disabled = false;
    selectedCell = null;
 	}
 	
 }
 /**********/
 function closeGameEndDialog(){
 	if(levelCompleted){
 	    clearArray();
 	 	startGame();
 	 }else{
 	 	restartGame();
 	 }
 }
 /***************/
 function showCellInred(cellId){
 //	var cell = document.getElementById(cellId);
 //	if(cell!=null){
 	   console.log("here in showCellInRed"+cellId);
 		cellId.style.color="red";
 //	}
 }
 /************/
 function removeAllSelected(){
 	var celllist = document.getElementsByClassName("grid-item");
 	var cells = Array.from(celllist);
 	cells.forEach( (cell) =>
 		{cell.classList.remove("selected-cell");});
 	
 }
 /**************
 function isCellValid(cellId){
 	var cellValue=[];
 	 for(i=0;i<9;i++)
     {
        var elid = "n"+i;
        var element = document.getElementById(elid);
        var ans = element.innerHTML;
        cellValue[i] = ans;
     }
 	var id=cellId.substring(1,2);
 	console.log("id is"+id);
 	var row=0;
 	var col=0;
 	if(id==0||id==3||id==6)
 	  col=0;
 	else if(id==1||id==4||id==7)
 	   col=1;
 	else
 	   col=2;     
 	for(row = 0;row<3;row++)
       {
          var sum=0;
             if(cellValue[(row*3)+col]==0)//incomplete row
                return true;
             sum = sum+cellValue[(row*3)+col];
	 
          if(sum!=100){
          	
           
          	return false;
          }
              
       }
       **row check completed*
       	if(id==0||id==1||id==2)
 	  row=0;
 	else if(id==3||id==4||id==5)
 	   row=1;
 	else
 	   row=2;  
 for(col = 0;col<3;col++)
       {
          var sum=0;
             if(cellValue[(row*3)+col]==0)//incomplete column
                return true;
             
             sum = sum+cellValue[(row*3)+col];
         // console.log("sum is "+sum);
          if(sum!=100){
          	 
          	return false;
          }

       }
 	
 }***/