var pagina_actual = 0;
var pagina_actual_popup = 0;
var directlink = {};
var paginas_requieren_login = [];

var respuesta = '';


// const channel = new BroadcastChannel('notification-nueva');
// const ultima_id = new BroadcastChannel('notification-id');

const consolaWeb = function(texto){
    if (typeof consola !== 'undefined'){
        consola.innerHTML = '<div> > ' + texto + '</div>' + consola.innerHTML;
    }
}

// const debug = new BroadcastChannel('debug');
// debug.addEventListener ('message', (event) => {

//     if(event.data == 'habilitarNotificacion'){
//         Notification.requestPermission(function(result) {
//             if (result === 'granted') {
//               navigator.serviceWorker.ready.then(function(registration) {
//               });
//             }
//         });
//     }
// });

// channel.addEventListener ('message', (event) => {
//     if (typeof(Storage) !== "undefined") {

//         notificaciones = JSON.parse(localStorage.getItem("notificaciones"));

        
//         notific_ids = notificaciones.map(a=>{return a.id});
        
//         a = 0;
//         event.data.notificaciones.forEach(nueva_notificacion=>{
//             if (!notific_ids.includes(nueva_notificacion.id)) {
//                 notificaciones.push({
//                     id:nueva_notificacion.id,
//                     titulo:nueva_notificacion.title,
//                     nota:nueva_notificacion.options.body
//                 });
//             }
//             if (parseInt(nueva_notificacion.id) > a ){
//                 a = parseInt(nueva_notificacion.id);
//             }
//         });

//         comando = {
//             cmd:'ultimo_id',
//             id: a
//         };
//         navigator.serviceWorker.controller.postMessage(comando);
//         // obtenerNotificaciones();
//     }
// });

function ultimaNotificacion(){
    if (typeof(Storage) !== "undefined") {
        a = 0;
        if(localStorage.getItem("notificaciones") !== "undefined"){
            notificaciones = JSON.parse(localStorage.getItem("notificaciones"));
        } else {
            notificaciones = [];
        }
        
        
        notificaciones.forEach(nueva_notificacion=>{
            if (parseInt(nueva_notificacion.id) > a ){
                a = parseInt(nueva_notificacion.id);
            }
        });
        return a;
    } else {
        return -1;
    }
}





// obtenerNotificaciones();
// setInterval(obtenerNotificaciones, 1000*60*10 );

// var actualNotificacion = {}













document.body.onload = function () {
    
    url = window.location.href;
    url = url.split('?');
    urlResult = {};
    if (url.length > 1){
        url = url[1].split('&');
        url.forEach(function(a){
            a = a.split('=');
            urlResult[a[0]] = a[1];
        });
    } else {
        url = [];
    }
    
    //history.pushState(null, '', `https://micronauta.dnsalias.net/web/urbano/?conf=${urlResult.conf}`);

    var URLsearch = window.location.search;
    respuesta = queryStringToJSON(URLsearch + g_login);

    if('serviceWorker' in navigator){
        
        navigator.serviceWorker.register('./sw.js?conf='+respuesta.conf)
        .then(reg=>{
            comando = {
                cmd:'param',
                cli: respuesta.conf
            };
            navigator.serviceWorker.controller.postMessage(comando);

            // navigator.serviceWorker.controller.postMessage({
            //     cmd:'ultimo_id',
            //     id:ultimaNotificacion()
            // });
            
            consolaWeb(`SW Registro ok`)
            consolaWeb(JSON.stringify(reg));
            
        })
        .catch(err=>{
            if (typeof consola !== 'undefined'){
                consolaWeb(`Error al tratar de registrar el SW`);
                consolaWeb(JSON.stringify(err));
            }
            
        })

    }

    // function consultarNotificacion(){
    //     xhr = new XMLHttpRequest();
    //     var url = "./api/api_cmd.php";
    //     xhr.open("POST", url, true);
    //     xhr.setRequestHeader("Content-type", "application/x-www-form-urlencoded");
    //     xhr.onreadystatechange = function () {
    //         if (xhr.readyState == 4 && xhr.status == 200) {
    //             var json = JSON.parse(xhr.responseText);
    //         } else {

    //         }
    //     }
    //     var data = `cmd=listado_notificaciones&cli=${respuesta.conf}`;
    //     xhr.send(data);
    // }
    
    // consultarNotificacion();
    // setTimeout( consultarNotificacion(), 1000*60*2 );
   

    fetch(`./api/api_cmd.php?cmd=configuracion&conf=${respuesta.conf}`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/x-www-form-urlencoded'
        },
        body: `cmd=configuracion&conf=${respuesta.conf}`
    }).then(a=>a.json()).then(json=>{
        if (json.status='ok'){
            
            directlink = json.directlink;
            paginas_requieren_login = json.paginas_requieren_login;
        }
        if (urlResult.iphone == 1){}else{
            if (paginas_requieren_login.indexOf(document.getElementsByClassName('pagina')[pagina_actual].getAttribute('id')) > -1 ){ //si es una pagina que requiere login
                if (!isLoginIn()){
                    popup_mostrar();
                    document.getElementById('fondogris2').style.display='block';
                    
                }
            }
        }
    });

    var x = document.getElementsByClassName("pagina");
    x[pagina_actual].style.display = "block";

    
    
    

    if(respuesta.pagina == 'mis_tarjetas'){
        
        ir_a_pagina('mis_tarjetas');
        if(respuesta.ok == 'false'){
            document.getElementById('mis_tarjetas_error').innerHTML = respuesta.msg;
            document.getElementById('mis_tarjetas_error').style.display = "block";
        }
        if(respuesta.ok == 'true'){
            cerrar_mensajes_error();
            document.getElementById('recarga_ok').style.display = 'block';
            document.getElementById('fondogris').style.display = 'block';
        }

    }
    if(respuesta.pagina == 'consultasaldo'){
        ir_a_pagina('consultasaldo');
    }
    if(respuesta.pagina == 'home'){
        ir_a_pagina('home');
    }
    if(respuesta.pagina == 'yaviene'){
        ir_a_pagina('yaviene');
    }
    if(respuesta.pagina == 'yaviene2'){
        ir_a_pagina('yaviene2');
    }
    if(respuesta.pagina == 'yaviene3'){
        ir_a_pagina('yaviene3');
    }
    if(respuesta.pagina == 'acercade'){
        ir_a_pagina('acercade');
    }
    if(respuesta.pagina == 'contacto'){
        ir_a_pagina('contacto');
    }
    

    if(respuesta.login){
        
        var json = JSON.parse(respuesta.login);

        
        if(json.status == 'OK'){
            localStorage.setItem("logged_ok",'ok');
            localStorage.setItem("userkey", json.result.userkey);
            localStorage.setItem("usernombre", json.result.usernombre.replace('+',' '));
            localStorage.setItem("userpicture", json.result.userpicture);
            // localStorage.setItem("useremail", json.result.email);
            
            global_logged = 'ok';
            globla_userkey = json.result.userkey;
            ocultar_popup();
            if (global_pagina != ''){
                ir_a_pagina(global_pagina);
            }
            isLoginIn();
            window.history.pushState({"html":'',"pageTitle":''},"", './?conf='+respuesta.conf);
        } else {
            document.getElementById('login_error').innerHTML = json.result.error_msg;
            document.getElementById('login_error').style.display = "block";
        }

        if(json.status == 'update'){
            document.getElementById('btn_update_usuario_google').setAttribute("userkey", json.result.userkey);
            document.getElementById('btn_update_usuario_google').setAttribute("usernombre", json.result.usernombre);
            document.getElementById('btn_update_usuario_google').setAttribute("userpicture", json.result.userpicture);
            // document.getElementById('btn_update_usuario_google').setAttribute("useremail", json.result.email);
            fn_abrir_dialogo('update_usuario_google');
            window.history.pushState({"html":'',"pageTitle":''},"", './');
        }
    }
}



function queryStringToJSON(queryString) {
    if(queryString.indexOf('?') > -1){
        queryString = queryString.split('?')[1];
    }
    var pairs = queryString.split('&');
    var result = {};
    pairs.forEach(function(pair) {
        pair = pair.split('=');
        result[pair[0]] = decodeURIComponent(pair[1] || '');
    });
    return result;
}

document.getElementById('btn_update_usuario_google').addEventListener('click',function(a){
    userkey = a.target.getAttribute("userkey");
    usernombre = a.target.getAttribute("usernombre");
    userpicture = a.target.getAttribute("userpicture");


    xhr = new XMLHttpRequest();
    var url = "./api/api_cmd.php";
    xhr.open("POST", url, true);
    xhr.setRequestHeader("Content-type", "application/x-www-form-urlencoded");
    xhr.onreadystatechange = function () {
        if (xhr.readyState == 4 && xhr.status == 200) {
            var json = JSON.parse(xhr.responseText);
            if (json.status='ok'){
                localStorage.setItem("logged_ok",'ok');
                localStorage.setItem("userkey", userkey);
                localStorage.setItem("usernombre", usernombre);
                localStorage.setItem("userpicture", userpicture);
                global_logged = 'ok';
                globla_userkey = userkey;
                ocultar_popup();
                cerrar_dialogos();
                isLoginIn();

                // this.e.dispatchEvent(new CustomEvent('onSelect', {
                //     detail: this.selected
                // }));
            }
        } else {

        }
    }
    var data = `cmd=update_google&userkey=${userkey}`;
    xhr.send(data);
});

// al presionar salir va a 'home'
bt_salir = document.getElementsByClassName('salir');
for (i=0; i<bt_salir.length; i++){
    bt_salir[i].addEventListener('click',function(){
        ir_a_pagina('home');
    });
}

// al presionar salir en un popup cierra el popup
bt_salir = document.getElementsByClassName('salir-popup');
for (i=0; i<bt_salir.length; i++){
    bt_salir[i].addEventListener('click',function(){
        ocultar_popup();
    });
}

// redirecciona al presionar un Tag de tipo Link
tag_link = document.getElementsByClassName('link');
for(i=0; i<tag_link.length; i++){
    tag_link[i].addEventListener('click',ir_a_link);
    
}

function ir_a_link(a){
    //document.getElementById('opciones_menu').style.display = 'none';
    cerrar_main_menu();
    if (a.type == 'click'){
        element = this;
    } else {
        element = a;
    }
    
    cerrar_dialogos();
    cerrar_mensajes_error();

    pagina = element.getAttribute('link');
    if (paginas_requieren_login.indexOf(pagina) > -1 ){ //si es una pagina que requiere login
        if (isLoginIn()){
            cerrar_mensajes_error();

            ir_a_pagina(pagina);
            return;
        } else {
            global_pagina = pagina;
            popup_mostrar();
            return;
        }
    } else{
        
        ir_a_pagina(pagina);
        
        return;
    }
}

tag_abrir_dialogo = document.getElementsByClassName('abrir_dialogo');
for(i=0; i<tag_abrir_dialogo.length; i++){
    tag_abrir_dialogo[i].addEventListener('click',abrir_dialogo);
}

function abrir_dialogo(a){
    if (a.type == 'click'){
        element = this;
    } else {
        element = a;
    }

    dialogo = element.getAttribute('dialogo');
    fn_abrir_dialogo(dialogo);
}

function fn_abrir_dialogo(dialogo){
    if (dialogo == 'confirmacion_recarga'){
        monto = 0;
        for(i=0; i<document.getElementsByName('rec_tar_monto').length; i++){
            if(document.getElementsByName('rec_tar_monto')[i].checked){
                if (document.getElementsByName('rec_tar_monto')[i].value == 'x'){
                    if (isNaN(parseInt(document.getElementById('rec_tar_monto').value))){
                        monto = 0;
                    } else {
                        monto = parseInt(document.getElementById('rec_tar_monto').value);
                    }
                } else {
                    monto = parseInt(document.getElementsByName('rec_tar_monto')[i].value);
                }
                break;
            }
        }
        
        if(monto < 1){
            document.getElementById('recargar_tarjeta_error').innerHTML = 'Debe espesificar un monto válido';
            document.getElementById('recargar_tarjeta_error').style.display = "block";
            return false
        }

        document.getElementById('importe_dialogo_confirmacion').innerHTML = monto;
        
    }

    cerrar_mensajes_error();
    document.getElementById(dialogo).style.display = 'block';
    document.getElementById('fondogris').style.display = 'block'; 
    
}

tag_link_popup = document.getElementsByClassName('link-popup');
for(i=0; i<tag_link_popup.length; i++){
    tag_link_popup[i].addEventListener('click',function(){
        pagina = this.getAttribute('link');
        if (this.getAttribute('redirect') == 'no'){
            global_pagina = '';
        }
        
        popup_mostrar();
        ir_a_pagina_popup(pagina);
    });
}

document.getElementById('fondogris').addEventListener('click',function(){
    ocultar_popup();
    cerrar_dialogos();
    //document.getElementById('opciones_menu').style.display='none';
    cerrar_main_menu();
});

var global_pagina = '';

function popup_mostrar(){
    document.getElementById('fondogris').style.display = 'block';
    document.getElementById('popup').style.display = 'block';
    cerrar_mensajes_error();
    ir_a_pagina_popup('login');
    
}

function ocultar_popup(){
    document.getElementById('fondogris').style.display = 'none';
    document.getElementById('fondogris2').style.display = 'none';
    document.getElementById('popup').style.display = 'none';
    
}

function abrir_edit_alias(uid){
    document.getElementById('div'+uid).style.display = 'block';
    document.getElementById('label'+uid).style.display = 'none';
    document.getElementById('input'+uid).value = document.getElementById('label'+uid).innerHTML;
    document.getElementById('input'+uid).focus();
}

function cerrar_edit_alias(){
    alias_div = document.getElementsByClassName('alias_div');
    for(i=0; i<alias_div.length; i++){
        uid = alias_div[i].getAttribute("id").substr(3);
        document.getElementById('div'+uid).style.display = 'none';
        document.getElementById('label'+uid).style.display = 'block';
    }
}

function grabar_edit_alias(uid){
    nombre_anterior = document.getElementById('label'+uid).innerHTML;
    document.getElementById('label'+uid).innerHTML = `<i class="w3-spin fa fa-sync fa-x1"></i>`;
    cerrar_edit_alias();
    global_userkey = localStorage.getItem("userkey");
    alias = document.getElementById('input'+uid).value;
    cerrar_mensajes_error();

    

    xhr = new XMLHttpRequest();
    var url = "./api/api_cmd.php";
    xhr.open("POST", url, true);
    xhr.setRequestHeader("Content-type", "application/x-www-form-urlencoded");
    xhr.onreadystatechange = function () {
        if (xhr.readyState == 4 && xhr.status == 200) {
            var json = JSON.parse(xhr.responseText);
            if (json.status == 'OK'){
                document.getElementById('label'+uid).innerHTML = document.getElementById('input'+uid).value;
            } else {
                document.getElementById('label'+uid).innerHTML = nombre_anterior;
            }
        } else {
        }
    }

    var data = `cmd=grabaraliastarjeta&uid=${encodeURIComponent(uid)}&alias=${encodeURIComponent(alias)}&userkey=${encodeURIComponent(global_userkey)}`;
    xhr.send(data);
}


function ir_a_pagina(pagina,id){

    if (pagina == 'instalar'){
        if (directlink[pagina].trim() != ''){
            window.location.href=directlink[pagina];
        } else {
            ayudaInstalacionDialogo.open();
        }
        return;
    }
    
    if (!document.getElementById(pagina)){
        if (directlink[pagina]){
            window.location.href=directlink[pagina];
        }
        return;
    }

    var x = document.getElementsByClassName("pagina");
    for (i=0; i<x.length;i++){
        x[i].style.display = "none";
    }
    pagina_actual = 0;

   
    
    document.getElementById(pagina).style.display = "block";
    document.body.dispatchEvent(new CustomEvent('page_open', {
        detail: {
            pagina: pagina,
            id: id,
        }
    }));

    if (pagina == 'mis_tarjetas'){
        if(!isLoginIn()){
            ir_a_pagina('home');
            return;
        }
        global_userkey = localStorage.getItem("userkey");
        cerrar_mensajes_error();

        xhr = new XMLHttpRequest();
        var url = "./api/api_cmd.php";
        xhr.open("POST", url, true);
        xhr.setRequestHeader("Content-type", "application/x-www-form-urlencoded");
        xhr.onreadystatechange = function () {
            if (xhr.readyState == 4 && xhr.status == 200) {
                var json = JSON.parse(xhr.responseText);
                if(json.status == 'OK'){
                    document.getElementById('tarjetas').innerHTML = '';
                    if (json.result.tarjetas.length > 0){
                        json.result.tarjetas.forEach(tj=>{
                            
                            document.getElementById('tarjetas').innerHTML += `

                            <div class="w3-display-container w3-col s12 m6 l4 w3-center"  style="display: flex; justify-content: center; margin-bottom:20px">
                                <div class="fondo w3-card w3-round-large w3-white w3-col s6 fondo" style="min-width:300px;max-width:300px; width:330px;height:200px; margin:0px 10px 10px 0px">
                                    <img src="./img/tarjeta.jpg" alt="Lights" style="position:relative; width:300px; height: 200px" >
                                </div>
                                
                                <div style="position: absolute; width: 300px; text-align: initial;">
                                    <div class="w3-col s12 w3-left-align">
                                        <br>
                                        <br>
                                        <div class="w3-col s12 w3-left-align" style="white-space: nowrap; overflow: hidden;text-overflow: ellipsis;">
                                            <div style="float:left; margin-right:7px">
                                                Alias
                                            </div>
                                            <div id="div${tj.uid}" class="alias_div" style="float:left;display:none">
                                                <input name="name${tj.uid}" id="input${tj.uid}" class="alias_input" style="float:left;width:200px; height:22px" type="text"
                                                onblur="cerrar_edit_alias()"
                                                onchange="grabar_edit_alias('${tj.uid}')">
                                                <div class="bgMenu w3-btn w3-round-xxlarge" style="float:left; padding:0px 10px 0px 10px" onclick="cerrar_edit_alias()">
                                                    <i class="fas fa-angle-double-right fa-x1"></i></div>
                                                </div>
                                            <b id="label${tj.uid}" class="alias_label">${tj.alias}</b>
                                        </div>
                                        
                                        
                                        <div class="w3-col s12 w3-left-align" style="white-space: nowrap; overflow: hidden;text-overflow: ellipsis;">
                                            Titular <b>${tj.titular}</b>
                                        </div>
                                        <div class="w3-col s12 w3-left-align">Nº de Tarjeta <b>${tj.id}</b></div>
                                        <div class="w3-col s12 w3-left-align">Vencimiento <b>${tj.vencimiento}</b></div>
                                        <div class="w3-col s12 w3-left-align">Saldo <b>${tj.saldo}</b></div>
                                        
                                        <div class="w3-col s6 w3-btn w3-small bgMenu w3-round-xxlarge" style="width:fit-content; margin-left:30px" onclick="ir_a_pagina('recargar_tarjeta','${tj.uid}')">
                                            Recargar 
                                        </div>
                                        <div class="w3-col s6 w3-btn w3-small bgMenu w3-round-xxlarge" style="width:fit-content; margin-left:30px" onclick="abrir_edit_alias('${tj.uid}');">
                                            Cambiar Alias
                                        </div>
                                    </div>
                                </div>
                            </div>
                            `;
                            
                        });

                        document.getElementById('tarjetas').innerHTML += `<br><br><br>`;

                    } else {
                        document.getElementById('tarjetas').innerHTML += `
                        <div class="w3-card w3-round w3-white link" link"recargar_tarjeta">
                            <div class="w3-container">
                                <div class="w3-center w3-large">No tiene tarjetas asociadas</div>
                                
                            </div>
                        </div>
                    `;
                    }
                    
                } else {
                    document.getElementById('mis_tarjetas_error').innerHTML = 'Error al intentar leer las tarjetas asociadas';
                    document.getElementById('mis_tarjetas_error').style.display = "block";
                }
            } else {
                
            }
        }

        var data = `cmd=mistarjetas&userkey=${encodeURIComponent(global_userkey)}`;
        xhr.send(data);
    }

    window.onbeforunload = function(){
        
    }

    if (pagina == 'recargar_tarjeta'){
        cerrar_mensajes_error();
        global_userkey = localStorage.getItem("userkey");

        xhr = new XMLHttpRequest();
        var url = "./api/api_cmd.php";
        xhr.open("POST", url, true);
        xhr.setRequestHeader("Content-type", "application/x-www-form-urlencoded");
        xhr.onreadystatechange = function () {
            if (xhr.readyState == 4 && xhr.status == 200) {
                var json = JSON.parse(xhr.responseText);
                if(json.status == 'OK'){
                    
                    document.getElementById('recarga_items').style.display = 'block';
                    document.getElementById('recarga_boton').style.display = 'block';
                    
                } else {
                    document.getElementById('recarga_items').style.display = 'none';
                    document.getElementById('recarga_boton').style.display = 'none';

                    document.getElementById('recargar_tarjeta_error').innerHTML = json.result.error_msg;
                    document.getElementById('recargar_tarjeta_error').style.display = "block";

                    document.getElementById('rec_tar_descripcion').innerHTML = '';
        
                    document.getElementById('rec_tar_titular').innerHTML = '';
                    document.getElementById('rec_tar_saldo').innerHTML = '';
                    document.getElementById('rec_tar_identificador').innerHTML = '';
                    document.getElementById('rec_tar_vencimiento').innerHTML = '';
                }
                document.getElementById('rec_tar_descripcion').innerHTML = json.result.alias;
        
                document.getElementById('rec_tar_titular').innerHTML = json.result.titular;
                document.getElementById('rec_tar_saldo').innerHTML = "$"+json.result.saldo;
                document.getElementById('rec_tar_identificador').innerHTML = json.result.identificador;
                document.getElementById('rec_tar_vencimiento').innerHTML = fechasql_a_dma(json.result.vencimiento);
                document.getElementById('rec_tar_serie_value').value = json.result.uid;
                document.getElementById('rec_tar_identificador_value').value = json.result.identificador;
            } else {

            }
        }

        var data = `cmd=tarjetadata&uid=${id}&userkey=${encodeURIComponent(global_userkey)}`;
        xhr.send(data);
    }

    if (pagina == 'mercado_pago'){
        cerrar_mensajes_error();
        global_userkey = localStorage.getItem("userkey");
        monto = 0;
        for(i=0; i<document.getElementsByName('rec_tar_monto').length; i++){
            if(document.getElementsByName('rec_tar_monto')[i].checked){
                if (document.getElementsByName('rec_tar_monto')[i].value == 'x'){
                    if (isNaN(parseInt(document.getElementById('rec_tar_monto').value))){
                        monto = 0;
                    } else {
                        monto = parseInt(document.getElementById('rec_tar_monto').value);
                    }
                } else {
                    monto = parseInt(document.getElementsByName('rec_tar_monto')[i].value);
                }
                break;
            }
        }
        if(monto == 0){
            document.getElementById('mercado_pago_error').innerHTML = 'Debe seleccionar un monto a cargar';
            document.getElementById('mercado_pago_error').style.display = "block";
            return
        }
        serie = document.getElementById('rec_tar_serie_value').value;
        identificador = document.getElementById('rec_tar_identificador_value').value;
        
        xhr = new XMLHttpRequest();
        var url = "./api/api_cmd.php";
        xhr.open("POST", url, true);
        xhr.setRequestHeader("Content-type", "application/x-www-form-urlencoded");
        xhr.onreadystatechange = ()=> {
            if (xhr.readyState == 4 && xhr.status == 200) {
                var json = JSON.parse(xhr.responseText);
                if(json.status == 'OK'){

                    location.href = json.result.url;

                } else {
                    document.getElementById('mercado_pago_error').style.display = "block";
                    document.getElementById('mercado_pago_error').innerHTML = 'Error al intentar acceder a Mercado Pago';
                    
                }
            } else {

            }
        }
        
        var data = `cmd=mp&monto=${monto}&serie=${serie}&identificador=${identificador}&userkey=${encodeURIComponent(global_userkey)}`;
        xhr.send(data);
    }

    if (pagina == 'consultasaldo'){
        document.getElementById('captcha').src = './seimag/securimage_show.php?' + Math.random();
        document.getElementById('captcha_code').value = '';
    }

    
}

function ir_a_pagina_popup(pagina){
    // document.getElementById('opciones_menu').style.display = 'none';
    cerrar_main_menu();

    var x = document.getElementsByClassName("pagina-popup");
    for (i=0; i<x.length;i++){
        x[i].style.display = "none";
    }
    pagina_actual_popup = 0;
    if (document.getElementById(pagina)){
        document.getElementById(pagina).style.display = "block";
        document.getElementById(pagina).focus();
        
        if (pagina == 'signup'){
            document.getElementById('signup_dni').value = '';
            document.getElementById('signup_email').value = '';
            document.getElementById('signup_password').value = '';
            document.getElementById('signup_password1').value = '';
            document.getElementById('signup_nombre').value = '';
            document.getElementById('signup_apellido').value = '';
            document.getElementById('signup_nacimiento').value = '';
            document.getElementById('signup_sexo').value = '';
            document.getElementById('signup_telefono').value = '';
            document.getElementById('signup_direccion').value = '';
            document.getElementById('signup_provincia').value = '';
            document.getElementById('signup_departamento').value = '';
            document.getElementById('signup_departamento').value = '';
        }
        

        document.getElementById('signup_email').disabled = false;
        document.getElementById('signup_password').disabled = false;
        document.getElementById('signup_password1').disabled = false;
    }
}

document.getElementById('signup_validar').addEventListener('click',function(){

    dni = document.getElementById('signup_dni').value;
    email = document.getElementById('signup_email').value;
    password = document.getElementById('signup_password').value;
    password1 = document.getElementById('signup_password1').value;
    if (!valida('dni',dni)){
        document.getElementById('signup_validar_error').innerHTML = 'DNI inválido';
        document.getElementById('signup_validar_error').style.display = "block";
        return false;
    };
    if (!valida('email',email)){
        document.getElementById('signup_validar_error').innerHTML = 'email inválido';
        document.getElementById('signup_validar_error').style.display = "block";
        return false;
    };
    if (!valida('password',password)){
        document.getElementById('signup_validar_error').innerHTML = 'Contraseña inválida';
        document.getElementById('signup_validar_error').style.display = "block";
        return false;
    };
    if (password != password1){
        document.getElementById('signup_validar_error').innerHTML = 'Las Contraseñas deben ser iguales';
        document.getElementById('signup_validar_error').style.display = "block";
        return false;
    }

    xhr = new XMLHttpRequest();
    var url = "./api/api_cmd.php";
    xhr.open("POST", url, true);
    xhr.setRequestHeader("Content-type", "application/x-www-form-urlencoded");
    xhr.onreadystatechange = function () {
        if (xhr.readyState == 4 && xhr.status == 200) {
            var json = JSON.parse(xhr.responseText);
            if(json.status == 'OK'){
                ir_a_pagina_popup('signup_2');
            } else {
                document.getElementById('signup_validar_error').innerHTML = json.result.error_msg;
                document.getElementById('signup_validar_error').style.display = "block";
            }
        } else {

        }
    }

    var data = `cmd=consultar_dniymail&email=${email}&dni=${dni}`;
    xhr.send(data);

});

document.getElementById('signup_validar_2').addEventListener('click',function(){
    nombre = document.getElementById('signup_nombre').value;
    apellido = document.getElementById('signup_apellido').value;
    nacimiento = document.getElementById('signup_nacimiento').value;
    sexo = document.getElementById('signup_sexo').value;

    if (!valida('nombre',nombre)){
        document.getElementById('signup_validar_error_2').innerHTML = 'Nombre inválido';
        document.getElementById('signup_validar_error_2').style.display = "block";
        return false
    };
    if (!valida('nombre',apellido)){
        document.getElementById('signup_validar_error_2').innerHTML = 'Apellido inválido';
        document.getElementById('signup_validar_error_2').style.display = "block";
        return false
    };
    if (!valida('fecha',nacimiento)){
        document.getElementById('signup_validar_error_2').innerHTML = 'Fecha inválida';
        document.getElementById('signup_validar_error_2').style.display = "block";
        return false
    };
    if (!valida('sexo',sexo)){
        document.getElementById('signup_validar_error_2').innerHTML = 'Sexo inválido';
        document.getElementById('signup_validar_error_2').style.display = "block";
        return false
    };

    if (!valida('email',email)){
        document.getElementById('signup_validar_error_2').innerHTML = 'email inválido';
        document.getElementById('signup_validar_error_2').style.display = "block";
        return false
    };

    ir_a_pagina_popup('signup_3');

    document.getElementById('signup_provincia').innerHTML = '';
    xhr = new XMLHttpRequest();
    var url = "./api/api_cmd.php";
    xhr.open("POST", url, true);
    xhr.setRequestHeader("Content-type", "application/x-www-form-urlencoded");
    xhr.onreadystatechange = function () {
        if (xhr.readyState == 4 && xhr.status == 200) {
            var json = JSON.parse(xhr.responseText);
            if (json.status='OK'){
                document.getElementById('signup_provincia').innerHTML = `<option value="" disabled selected>Elija una opción</option>`;
                if (json.result){
                    json.result.forEach(provincia=>{
                        document.getElementById('signup_provincia').innerHTML += `<option value="${provincia.geop_id}">${provincia.geop_nombre}</option>`;
                    });
                }
            }
        } else {

        }
    }

    var data = `cmd=provincia`;
    xhr.send(data);
});

document.getElementById('signup_validar_3').addEventListener('click',function(){
    telefono = document.getElementById('signup_telefono').value;
    direccion = document.getElementById('signup_direccion').value;
    provincia = document.getElementById('signup_provincia').value;
    departamento = document.getElementById('signup_departamento').value;
    localidada = document.getElementById('signup_localidad').value;

    if (!valida('telefono',telefono)){
        document.getElementById('signup_validar_error_3').innerHTML = 'Teléfono inválido';
        document.getElementById('signup_validar_error_3').style.display = "block";
        return false
    };
    if (!valida('direccion',direccion)){
        document.getElementById('signup_validar_error_3').innerHTML = 'Dirección inválida';
        document.getElementById('signup_validar_error_3').style.display = "block";
        return false
    };

    if (!valida('provincia',provincia)){
        document.getElementById('signup_validar_error_3').innerHTML = 'Debe seleccionar una Provincia';
        document.getElementById('signup_validar_error_3').style.display = "block";
        return false
    };

    if (!valida('departamento',departamento)){
        document.getElementById('signup_validar_error_3').innerHTML = 'Debe seleccionar un Departamento';
        document.getElementById('signup_validar_error_3').syle.display = "block";
        return false
    };

    if (!valida('localidad',localidada)){
        document.getElementById('signup_validar_error_3').innerHTML = 'Debe seleccionar una localidad';
        document.getElementById('signup_validar_error_3').style.display = "block";
        return false
    };

    document.getElementsByClassName("form_signup");
    var form = {}
    for(i = 0; i < document.getElementsByClassName("form_signup").length; i++){
        form[document.getElementsByClassName("form_signup")[i].id] = document.getElementsByClassName("form_signup")[i].value;
    }

    xhr = new XMLHttpRequest();
    var url = "./api/api_cmd.php";
    xhr.open("POST", url, true);
    xhr.setRequestHeader("Content-type", "application/x-www-form-urlencoded");
    xhr.onreadystatechange = function () {
        if (xhr.readyState == 4 && xhr.status == 200) {
            var json = JSON.parse(xhr.responseText);

            if(json.status == 'OK'){
                ir_a_pagina_popup('signup_ok');
            } else {
                ir_a_pagina_popup('signup_error');
            }
        } else {

        }
    }
    var data = `cmd=enviar_email&form=${JSON.stringify(form)}`;
    xhr.send(data);
});

document.getElementById('signup_provincia').addEventListener('change',function(){
    provincia = this.value;
    
    document.getElementById('signup_departamento').disabled = true;
    document.getElementById('signup_localidad').disabled = true;
    if (this.value > 0){
        xhr = new XMLHttpRequest();
        var url = "./api/api_cmd.php";
        xhr.open("POST", url, true);
        xhr.setRequestHeader("Content-type", "application/x-www-form-urlencoded");
        xhr.onreadystatechange = function () {
            if (xhr.readyState == 4 && xhr.status == 200) {
                var json = JSON.parse(xhr.responseText);
                if (json.status='OK'){
                    document.getElementById('signup_departamento').innerHTML = `<option value="" disabled selected>Elija una opción</option>`;
                    json.result.forEach(departamento=>{
                        document.getElementById('signup_departamento').innerHTML += `<option value="${departamento.geod_id}">${departamento.geod_nombre}</option>`;
                    });
    
                    document.getElementById('signup_departamento').disabled = false;
                }
            } else {

            }
        }

        var data = `cmd=departamento&provincia=${provincia}`;
        xhr.send(data);
    } else {
    
    }
});

document.getElementById('signup_departamento').addEventListener('change',function(){
    departamento = this.value;
    
    if (this.value > 0){
        xhr = new XMLHttpRequest();
        var url = "./api/api_cmd.php";
        xhr.open("POST", url, true);
        xhr.setRequestHeader("Content-type", "application/x-www-form-urlencoded");
        xhr.onreadystatechange = function () {
            if (xhr.readyState == 4 && xhr.status == 200) {
                var json = JSON.parse(xhr.responseText);
                if (json.status='ok'){
                    document.getElementById('signup_localidad').innerHTML = `<option value="" disabled selected>Elija una opción</option>`;
                    json.result.forEach(localidad=>{
                        document.getElementById('signup_localidad').innerHTML += `<option value="${localidad.geol_id}">${localidad.geol_nombre}</option>`;
                    });
    
                    document.getElementById('signup_localidad').disabled = false;
                }
            } else {

            }
        }

        var data = `cmd=localidad&departamento=${departamento}`;
        xhr.send(data);
    } else {
    
        document.getElementById('signup_localidad').disabled = true;
    }
});

function cerrar_mensajes_error(){
    var x = document.getElementsByClassName('error_msg');
    for (i=0; i<x.length;i++){
        x[i].style.display = "none";
    }
}

function cerrar_dialogos(){
    tag_dialogo = document.getElementsByClassName('dialogo');
    for(i=0;i<tag_dialogo.length;i++){
        document.getElementById('fondogris').style.display = 'none';
        document.getElementById('fondogris2').style.display = 'none';
        tag_dialogo[i].style.display = 'none';
    }
    
}

function valida(tipo,dato){
    if(tipo.toUpperCase() == 'DNI'){
        var ex_regular_dni = /^\d{8}(?:[-\s]\d{4})?$/;
        if(ex_regular_dni.test (dato) == true){
            return true;
        }else{
            return false;
        }
    }
    if(tipo.toUpperCase() == 'NOMBRE'){
        var ex_regular_fecha=/^[a-zA-ZÑñÁáÉéÍíÓóÚúÜü\s]+$/;
        if(ex_regular_fecha.test (dato) == true){
            return true;
        }else{
            return false;
        }
    }
    if(tipo.toUpperCase() == 'FECHA'){
        var ex_regular_fecha=/^([0-9]{4})\-([0-9]{2})\-([0-9]{2})$/;
        if(ex_regular_fecha.test (dato) == true){
            return true;
        }else{
            return false;
        }
    }

    if(tipo.toUpperCase() == 'SEXO'){
        var ex_regular_fecha=/^([MF]{1})$/;
        if(ex_regular_fecha.test (dato) == true){
            return true;
        }else{
            return false;
        }
    }

    if(tipo.toUpperCase() == 'TELEFONO'){
        if(is_numeric(dato) && dato.length > 6 && dato.length < 14){
            return true;
        }else{
            return false;
        }
    }

    if(tipo.toUpperCase() == 'DIRECCION'){
        if(dato.length > 3){
            return true;
        }else{
            return false;
        }
    }
    
    if(tipo.toUpperCase() == 'PROVINCIA'){
        if(parseInt(dato) > 0){
            return true;
        }else{
            return false;
        }
    }

    if(tipo.toUpperCase() == 'DEPARTAMENTO'){
        if(parseInt(dato) > 0){
            return true;
        }else{
            return false;
        }
    }

    if(tipo.toUpperCase() == 'LOCALIDAD'){
        if(parseInt(dato) > 0){
            return true;
        }else{
            return false;
        }
    }

    if(tipo.toUpperCase() == 'EMAIL'){
        emailRegex = /^[-\w.%+]{1,64}@(?:[A-Z0-9-]{1,63}\.){1,125}[A-Z]{2,63}$/i;
        if (emailRegex.test(dato)) {
            return true;
        } else {
            return false;
        }
    }

    if(tipo.toUpperCase() == 'PASSWORD'){
        if (dato.length >= 8) {
            return true;
        } else {
            return false;
        }
    }

    if(tipo.toUpperCase() == 'NUM_TARJETA'){
        if (dato.length >= 5) {
            return true;
        } else {
            return false;
        }
    }

    if(tipo.toUpperCase() == 'ALIAS_TAR'){
        if (dato.length <= 25 && dato.length > 0) {
            return true;
        } else {
            return false;
        }
    }

    if(tipo.toUpperCase() == 'MENSAJE'){
        if (dato.length >= 20) {
            return true;
        } else {
            return false;
        }
    }
   
}

function is_numeric(value) {
    return !isNaN(parseFloat(value)) && isFinite(value);
}

var global_logged;
var global_userkey;

function isLoginIn(){
    if (typeof(Storage) !== "undefined") {
        global_logged = localStorage.getItem("logged_ok");
    }
    if (global_logged == 'ok'){
        document.getElementById('login_link').style.display = "none";
        document.getElementById('logout_link').style.display = "block";
        
        document.getElementById('login_nombre').style.display = 'block';
        document.getElementById('login_nombre').innerHTML = localStorage.getItem("usernombre");
        
        if (localStorage.getItem("userpicture") == ''){
            document.getElementById('login_icon').style.display = 'block';
            document.getElementById('login_picture').style.display = 'none';
            document.getElementById('login_picture').src = '';
        } else {
            document.getElementById('login_icon').style.display = 'none';
            document.getElementById('login_picture').style.display = 'block';
            document.getElementById('login_picture').src = localStorage.getItem("userpicture");
        }

        let userkey=localStorage.getItem("userkey");
                
        if(userkey){
        
            var URLsearch = window.location.search;
            respuesta = queryStringToJSON(URLsearch + g_login);
            conf = respuesta.conf;
            param={
                conf:conf,
                id:userkey,
            }
            fetch("./api/api_cmd.php?cmd=get_perfil",{
                method: 'POST',
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded',
                },
                body: new URLSearchParams(param),
            }).then(a=>a.json()).then(respuesta=>{
                if(!respuesta.ok){
                    console.log(`no se obtuvo perfil. ${respuesta.error_line}`);
                    return;
                }
                if (respuesta.a.data){
                    localStorage.setItem("nombre_emergencia",respuesta.a.data.usuario.nombre_cto_emergencia);
                    localStorage.setItem("telefono_emergencia",respuesta.a.data.usuario.telefono_cto_emergencia);
                }
                
            });
        }
        
        return true;

    } else {
        document.getElementById('login_link').style.display = "block";
        document.getElementById('logout_link').style.display = "none";

        document.getElementById('login_icon').style.display = 'none';
        document.getElementById('login_nombre').style.display = 'none';
        document.getElementById('login_nombre').innerHTML = "";
        document.getElementById('login_picture').style.display = 'none';
        document.getElementById('login_picture').src = '';
        
        global_logged = 'no';
        localStorage.setItem("logged_ok","no");
        localStorage.removeItem("userkey");
        localStorage.removeItem("usernombre");
        localStorage.removeItem("userpicture");

        localStorage.removeItem("nombre_emergencia");
        localStorage.removeItem("telefono_emergencia");
        // auth.signOut();
        return false;
    }
}


document.getElementById('login_invitado').addEventListener('click',function(){
    paginas_requieren_login = [];
    global_logged = 'no';
    localStorage.setItem("logged_ok","no");
    localStorage.removeItem("userkey");
    localStorage.removeItem("usernombre");
    localStorage.removeItem("userpicture");

    localStorage.removeItem("nombre_emergencia");
    localStorage.removeItem("telefono_emergencia");
    ocultar_popup();
});



const login_google = ()=>{
    

    //*************************************    LOGIN FIREBASE    ***********************************/
    // const provider = new firebase.auth.GoogleAuthProvider();
    // auth.signInWithPopup(provider)
    // .then(result=>{
    //     email = result.additionalUserInfo.profile.email;
    //     userkey = result.additionalUserInfo.profile.id;
    //     nombre = result.additionalUserInfo.profile.given_name;
    //     picture = result.additionalUserInfo.profile.picture;
    //     //googletoken = result.additionalUserInfo.credential.idToken;

    //     //login_integradora(email, userkey, picture);

    //     localStorage.setItem("logged_ok",'ok');
    //     localStorage.setItem("userkey", userkey);
    //     localStorage.setItem("usernombre", nombre);
    //     localStorage.setItem("userpicture", picture);
    //     global_logged = 'ok';
    //     //globla_userkey = googletoken;
    //     ocultar_popup();
    //     if (global_pagina != ''){
    //         ir_a_pagina(global_pagina);
    //     }
    //     isLoginIn();
    // })
    // .catch(err=>{

    // })
    //**********************************    FIN LOGIN FIREBASE    ***********************************/

    cerrar_mensajes_error();
    global_userkey = localStorage.getItem("userkey");
    //xhr = new XMLHttpRequest();
    var url = "./api/api_cmd.php";
    //xhr.open("POST", url, true);
    //xhr.setRequestHeader("Content-type", "application/x-www-form-urlencoded");
    //xhr.onreadystatechange = function () {
        //if (xhr.readyState == 4 && xhr.status == 200) {

    var URLsearch = window.location.search;
    respuesta = queryStringToJSON(URLsearch);
    fetch(url,{
        method: 'POST',
        body:`cmd=login_google&conf=${respuesta.conf}`,
        headers: {
            "Content-type": "application/x-www-form-urlencoded"
        }
    }).then(a=>a.json()).then(function(json){
            //var json = JSON.parse(xhr.responseText);
            if(json.status == 'OK'){
                location.href = json.result.url;
                event.preventDefault()
            } else {
                document.getElementById('login_main_error').innerHTML = 'Error al intentar acceder a Google';
                document.getElementById('login_main_error').style.display = "block";
            }
    });
        //} else {

        //}
    //}
    //var URLsearch = window.location.search;
    //respuesta = queryStringToJSON(URLsearch);

    //var data = `cmd=login_google&conf=${respuesta.conf}`;
    //xhr.send(data);
}

document.getElementById('login_google').addEventListener('click',login_google);

document.getElementById('login_finalizar').addEventListener('click',function(){
    
    email = document.getElementById('login_email').value;
    password = document.getElementById('login_password').value;
    if (!valida('email',email)){
        document.getElementById('login_error').innerHTML = 'email inválido';
        document.getElementById('login_error').style.display = "block";
        return false
    };
    if (!valida('password',password)){
        document.getElementById('login_error').innerHTML = 'password inválido';
        document.getElementById('login_error').style.display = "block";
        return false
    };
    
    login_integradora(email, password);
});

function login_integradora(email, password, userpicture = ''){
    xhr = new XMLHttpRequest();
    var url = "./api/api_cmd.php";
    xhr.open("POST", url, true);
    xhr.setRequestHeader("Content-type", "application/x-www-form-urlencoded");
    xhr.onreadystatechange = function () {
        if (xhr.readyState == 4 && xhr.status == 200) {
            var json = JSON.parse(xhr.responseText);
            if(json.status == 'OK'){
                localStorage.setItem("logged_ok",'ok');
                localStorage.setItem("userkey", json.result.userkey);
                localStorage.setItem("usernombre", json.result.usernombre);
                localStorage.setItem("userpicture", userpicture);
                global_logged = 'ok';
                globla_userkey = json.result.userkey;
                ocultar_popup();
                if (global_pagina != ''){
                    ir_a_pagina(global_pagina);
                }
                isLoginIn();
            } else {
                if (auth.currentUser != null){
                    ir_a_pagina_popup('signup');
                    document.getElementById('signup_email').value  = auth.currentUser.email;
                    document.getElementById('signup_email').disabled  = true;
                    document.getElementById('signup_password').value  = password;
                    document.getElementById('signup_password').disabled  = true;
                    document.getElementById('signup_password1').value  = password;
                    document.getElementById('signup_password1').disabled  = true;
                }
                document.getElementById('login_error').innerHTML = json.result.error_msg;
                document.getElementById('login_error').style.display = "block";
            }
        } else {

        }
    }
    var data = `cmd=login&email=${email}&password=${password}`;
    xhr.send(data);
}


document.getElementById('logout_finalizar').addEventListener('click',function(){
    ir_a_pagina('home');
    global_logged = 'no';
    localStorage.setItem("logged_ok","no");
    localStorage.removeItem("userkey");
    localStorage.removeItem("usernombre");
    localStorage.removeItem("userpicture");

    localStorage.removeItem("nombre_emergencia");
    localStorage.removeItem("telefono_emergencia");
    ocultar_popup();
    isLoginIn();
    // auth.signOut().then(()=>{

    // });
});

function fechasql_a_dma(fecha){
    if(fecha){
        a = fecha.split(" ");
        b = a[0].split("-");
        return b[2]+"/"+b[1]+"/"+b[0];
    }
    return '';
}