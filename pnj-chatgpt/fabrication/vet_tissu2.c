// gcc -O3 -march=native -ffast-math -shared -fPIC : tissu XPBD + collision avec le corps (grille de distance)
#include <math.h>
#include <string.h>
#include <stdlib.h>
static float G(const float*S,const int*d,float x,float y,float z){int i=x,j=y,k=z;if(i<0||j<0||k<0||i>=d[0]-1||j>=d[1]-1||k>=d[2]-1)return .1f;float a=x-i,b=y-j,c=z-k;const float*p=S+((long)i*d[1]+j)*d[2]+k;int X=d[1]*d[2],Y=d[2];
return (1-a)*((1-b)*((1-c)*p[0]+c*p[1])+b*((1-c)*p[Y]+c*p[Y+1]))+a*((1-b)*((1-c)*p[X]+c*p[X+1])+b*((1-c)*p[X+Y]+c*p[X+Y+1]));}
void sim2(int n,const float*fixe,float*x,int m,const int*e,const float*L,const float*comp,const float*S,const int*d,const float*o,float h,float marge,int pas,int it,float dt,float frot,float amort){
 float*v=calloc(n*3,4),*q=malloc(n*12);
 for(int s=0;s<pas;s++){ memcpy(q,x,n*12);
  for(int i=0;i<n;i++){if(fixe[i]>0)continue;v[i*3+1]-=9.8f*dt;for(int j=0;j<3;j++){v[i*3+j]*=amort;x[i*3+j]+=v[i*3+j]*dt;}}
  for(int t=0;t<it;t++){
   for(int k=0;k<m;k++){int a=e[k*2]*3,b=e[k*2+1]*3;float X=x[a]-x[b],Y=x[a+1]-x[b+1],Z=x[a+2]-x[b+2],l=sqrtf(X*X+Y*Y+Z*Z)+1e-9f,c=(l-L[k])/(l*2)*comp[k];if(comp[k]<.3f&&0)continue;{float fa=1-fixe[a/3],fb=1-fixe[b/3];x[a]-=X*c*fa;x[a+1]-=Y*c*fa;x[a+2]-=Z*c*fa;x[b]+=X*c*fb;x[b+1]+=Y*c*fb;x[b+2]+=Z*c*fb;}}
   for(int i=0;i<n;i++){if(fixe[i]>0)continue;float*p=x+i*3,g[3],u[3];for(int j=0;j<3;j++)u[j]=(p[j]-o[j])/h;float D=G(S,d,u[0],u[1],u[2]);if(D<marge){float r=.8f;g[0]=G(S,d,u[0]+r,u[1],u[2])-G(S,d,u[0]-r,u[1],u[2]);g[1]=G(S,d,u[0],u[1]+r,u[2])-G(S,d,u[0],u[1]-r,u[2]);g[2]=G(S,d,u[0],u[1],u[2]+r)-G(S,d,u[0],u[1],u[2]-r);float l=sqrtf(g[0]*g[0]+g[1]*g[1]+g[2]*g[2])+1e-9f;for(int j=0;j<3;j++){p[j]+=g[j]/l*(marge-D);p[j]-=(p[j]-q[i*3+j])*frot;}}}
  }
  for(int i=0;i<n*3;i++)v[i]=(x[i]-q[i])/dt;
 } free(v);free(q);}
